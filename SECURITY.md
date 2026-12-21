# Reporting a security issue

Use a private report to the maintainer for sensitive issues. Keep secrets out of public issues, screenshots and pull requests. If an API key has been exposed, revoke it with its provider.

Local production settings belong in `.env.local`. Never add a public prefix to API keys. The Pages job uploads only the checked static output in `_site`. SQLite databases, temporary exports and local tools are excluded from version control.

请在本机私有配置中保存密钥。提交代码前确认暂存区不含配置副本或数据库。
