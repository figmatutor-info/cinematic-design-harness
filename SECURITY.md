# Security

This project produces local HTML files and runs local scripts; it has no server component and handles no credentials.

- The assembler rejects network URLs, `import`/`require` and storage APIs in presentations, so generated HTML makes no
  network requests.
- Never put API keys, passwords or personal data in a presentation or in an issue attachment.

To report a vulnerability (for example a way for presentation code or a crafted HTML file to make the tools write
outside the project folder), use GitHub's private vulnerability reporting on this repository ("Security" tab →
"Report a vulnerability") instead of a public issue. Please include the release version and steps to reproduce.
