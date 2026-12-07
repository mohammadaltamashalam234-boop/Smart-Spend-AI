import json
from playwright.sync_api import sync_playwright
errs=[]; results=[]
def ok(name, cond): results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ")+name)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1280,"height":900})
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:5173/")
    pg.wait_for_url("**/login", timeout=5000); ok("redirect to login", "/login" in pg.url)
    pg.fill("#email","demo@smartspend.ai"); pg.fill("#password","wrong1234"); pg.click("button:has-text('Sign in')")
    pg.wait_for_selector("text=Incorrect email or password"); ok("invalid login message", True)
    pg.fill("#password","Demo@12345"); pg.click("button:has-text('Sign in')")
    pg.wait_for_selector("text=Total income"); ok("login -> dashboard", True)
    pg.wait_for_timeout(1200); pg.screenshot(path="/tmp/shot_dashboard.png", full_page=True)
    # Expenses: add, edit, delete
    pg.click("a:has-text('Expenses')"); pg.wait_for_selector("text=Add expense")
    pg.click("button:has-text('+ Add expense')")
    pg.fill("#description","E2E Test Coffee"); pg.fill("#amount","123.45"); pg.select_option("#category", label="Food & Dining")
    pg.click("button:has-text('Save')"); pg.wait_for_selector("text=E2E Test Coffee"); ok("add expense visible", True)
    pg.fill("#search","E2E Test"); pg.wait_for_timeout(600)
    ok("search filters to 1 row", pg.locator("tbody tr").count()==1)
    pg.click("button:has-text('Edit')"); pg.fill("#amount","200"); pg.click("button:has-text('Save')")
    pg.wait_for_selector("text=₹200.00"); ok("edit expense amount", True)
    pg.screenshot(path="/tmp/shot_expenses.png")
    pg.click("tbody button:has-text('Delete')"); pg.click("[role=dialog] button:has-text('Delete')")
    pg.wait_for_selector("text=No expenses match your filters"); ok("delete expense -> empty state", True)
    # Income add
    pg.click("a:has-text('Income')"); pg.click("button:has-text('+ Add income')")
    pg.fill("#source","E2E Bonus"); pg.fill("#amount","999"); pg.click("button:has-text('Save')")
    pg.wait_for_selector("text=E2E Bonus"); ok("add income visible", True)
    # Budgets
    pg.click("a:has-text('Budgets')"); pg.wait_for_selector("text=Overall monthly budget")
    ok("budget cards render", pg.locator("[role=progressbar]").count()>=3)
    pg.click("button:has-text('+ New budget')"); pg.select_option("#cat", label="Transport"); pg.fill("#amount","3000"); pg.click("button:has-text('Save')")
    pg.wait_for_selector("text=Budget created"); ok("create budget", True)
    pg.screenshot(path="/tmp/shot_budgets.png", full_page=True)
    # Analytics + CSV
    pg.click("a:has-text('Analytics')"); pg.wait_for_selector("text=Weekly spending"); pg.wait_for_timeout(1000)
    with pg.expect_download() as d: pg.click("button:has-text('Export CSV')")
    path=d.value.path(); txt=open(path).read(); ok("CSV export downloads with header+rows", txt.startswith("date,type,category") and len(txt.splitlines())>5)
    pg.screenshot(path="/tmp/shot_analytics.png", full_page=True)
    # AI assistant
    pg.click("a:has-text('AI Assistant')"); pg.wait_for_selector("text=Demo mode")
    pg.fill("[aria-label=Message]","Where am I overspending?"); pg.click("button:has-text('Send')")
    pg.wait_for_selector("text=Biggest category"); ok("AI answer uses real data", True)
    pg.click("text=How was this answered?"); ok("RAG/tool trace shown", pg.locator("text=get_category_breakdown").count()>0)
    pg.screenshot(path="/tmp/shot_ai.png")
    # Profile: currency + theme
    pg.click("a:has-text('Profile')"); pg.select_option("#cur", "USD"); pg.select_option("#theme","dark"); pg.click("button:has-text('Save changes')")
    pg.wait_for_selector("text=Profile saved"); ok("profile saved + dark mode applied", pg.evaluate("document.documentElement.classList.contains('dark')"))
    pg.screenshot(path="/tmp/shot_profile_dark.png")
    # mobile
    pg.set_viewport_size({"width":390,"height":800}); pg.click("a:has-text('Profile')") if False else None
    pg.goto("http://localhost:5173/"); pg.wait_for_selector("text=Total income"); pg.screenshot(path="/tmp/shot_mobile.png")
    ok("mobile hamburger visible", pg.locator("[aria-label='Open menu']").is_visible())
    # logout
    pg.set_viewport_size({"width":1280,"height":900}); pg.click("button:has-text('Logout')"); pg.wait_for_selector("text=Sign in")
    pg.goto("http://localhost:5173/expenses"); pg.wait_for_url("**/login", timeout=5000); ok("after logout protected route redirects", "/login" in pg.url)
    b.close()
print("console errors:", [e for e in errs if "favicon" not in e][:5])
print(f"{sum(1 for _,c in results if c)}/{len(results)} E2E checks passed")
