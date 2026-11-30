process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  "postgresql://user:pass@localhost:5432/test_db?schema=public";
process.env.LOG_LEVEL = "error";