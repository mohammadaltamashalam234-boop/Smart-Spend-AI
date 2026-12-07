CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001

CREATE TABLE revoked_tokens (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    jti VARCHAR(64) NOT NULL, 
    expires_at DATETIME NOT NULL, 
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_revoked_tokens_jti ON revoked_tokens (jti);

CREATE TABLE users (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    email VARCHAR(255) NOT NULL, 
    password_hash VARCHAR(255) NOT NULL, 
    full_name VARCHAR(120) NOT NULL, 
    currency VARCHAR(3) NOT NULL, 
    theme VARCHAR(10) NOT NULL, 
    is_active BOOL NOT NULL, 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_users_email ON users (email);

CREATE TABLE ai_conversations (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    title VARCHAR(160) NOT NULL, 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_ai_conversations_user_id ON ai_conversations (user_id);

CREATE TABLE categories (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    name VARCHAR(60) NOT NULL, 
    kind VARCHAR(10) NOT NULL, 
    color VARCHAR(9) NOT NULL, 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
    CONSTRAINT uq_category_user_name_kind UNIQUE (user_id, name, kind)
);

CREATE INDEX ix_categories_user_id ON categories (user_id);

CREATE TABLE income_transactions (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    source VARCHAR(120) NOT NULL, 
    amount NUMERIC(12, 2) NOT NULL, 
    date DATE NOT NULL, 
    description VARCHAR(255), 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_income_transactions_user_id ON income_transactions (user_id);

CREATE INDEX ix_income_user_date ON income_transactions (user_id, date);

CREATE TABLE ai_messages (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    conversation_id INTEGER NOT NULL, 
    `role` VARCHAR(10) NOT NULL, 
    content TEXT NOT NULL, 
    meta JSON, 
    created_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(conversation_id) REFERENCES ai_conversations (id) ON DELETE CASCADE
);

CREATE INDEX ix_ai_messages_conversation_id ON ai_messages (conversation_id);

CREATE TABLE budgets (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    category_id INTEGER, 
    year INTEGER NOT NULL, 
    month INTEGER NOT NULL, 
    amount NUMERIC(12, 2) NOT NULL, 
    alert_threshold INTEGER NOT NULL, 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(category_id) REFERENCES categories (id) ON DELETE CASCADE, 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
    CONSTRAINT uq_budget_user_period_category UNIQUE (user_id, year, month, category_id)
);

CREATE INDEX ix_budget_user_period ON budgets (user_id, year, month);

CREATE TABLE expense_transactions (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    category_id INTEGER, 
    amount NUMERIC(12, 2) NOT NULL, 
    date DATE NOT NULL, 
    description VARCHAR(255) NOT NULL, 
    payment_method VARCHAR(30), 
    created_at DATETIME NOT NULL, 
    updated_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(category_id) REFERENCES categories (id) ON DELETE SET NULL, 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_expense_transactions_user_id ON expense_transactions (user_id);

CREATE INDEX ix_expense_user_category ON expense_transactions (user_id, category_id);

CREATE INDEX ix_expense_user_date ON expense_transactions (user_id, date);

CREATE TABLE notifications (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    user_id INTEGER NOT NULL, 
    budget_id INTEGER, 
    level VARCHAR(10) NOT NULL, 
    title VARCHAR(160) NOT NULL, 
    message TEXT NOT NULL, 
    is_read BOOL NOT NULL, 
    created_at DATETIME NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(budget_id) REFERENCES budgets (id) ON DELETE SET NULL, 
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_notification_user_read ON notifications (user_id, is_read);

INSERT INTO alembic_version (version_num) VALUES ('0001');

