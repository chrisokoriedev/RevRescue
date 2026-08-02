CREATE TABLE IF NOT EXISTS recovery_logs (
    id UUID PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    scenario VARCHAR(50) NOT NULL,
    mrr DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    plan_id VARCHAR(255),
    call_run_id VARCHAR(255),
    outcome TEXT,
    churn_reason TEXT,
    prompt TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);
