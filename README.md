API for subscribing to GitHub repository releases notifications
To satrt: docker-compose up --build
Swagger docs available at:
docs/swagger.yaml
Open in https://editor.swagger.io
How it works:
- User subscribes to repository
- Service validates repository via GitHub API
- Background job checks for new releases
- Emails are sent when new tag appears
Monolithic service:
- API layer
- GitHub client
- Scanner (cron job)
- Email notifier
- Database