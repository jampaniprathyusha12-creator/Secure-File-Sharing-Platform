# SecureShare – Secure File Sharing Platform

## Overview

SecureShare is a web-based file-sharing application developed using Node.js, Express.js, SQLite, and JavaScript.

It allows users to upload files and generate secure download links with configurable expiration times and download limits.

The platform focuses on protecting uploaded files, preventing unauthorized access, and automatically removing expired file-sharing links.

## Features

- Secure file uploads
- Randomly generated download tokens
- SHA-256 token hashing
- Configurable link expiration
- Maximum download limits
- File type and content validation
- 10 MB upload size restriction
- Automatic cleanup of expired files
- Rate limiting for API requests
- HTTP security headers using Helmet
- Copyable secure download links
- SQLite database storage

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Web page structure |
| CSS | User interface design |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Server and API routes |
| SQLite | Database |
| Multer | File upload handling |
| Helmet | Security headers |
| Express Rate Limit | API request limiting |
| Crypto | Secure token generation and hashing |

## Project Structure

```text
Secure-File-Sharing-Platform/
├── database/
│   ├── database.js
│   └── cleanup.js
├── routes/
│   └── fileRoutes.js
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── uploads/
├── screenshots/
├── .env
├── .gitignore
├── package.json
└── server.js
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Secure-File-Sharing-Platform
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file:

```env
PORT=5000
BASE_URL=http://localhost:5000
```

### 4. Start the application

Development mode:

```bash
npm run dev
```

Normal mode:

```bash
npm start
```

### 5. Open the application

```text
http://localhost:5000
```

## Security Implementation

1. Random cryptographic tokens are generated for download links.
2. Only SHA-256 hashes of download tokens are stored in the database.
3. Uploaded files are stored outside the public directory.
4. File extensions, MIME types, and file signatures are validated.
5. Upload size is restricted to 10 MB.
6. Download links have expiration timestamps.
7. Download limits prevent unlimited access.
8. Helmet adds HTTP security headers.
9. Express Rate Limit restricts excessive API requests.
10. Expired files and links are periodically cleaned up.

## Testing

| Test | Expected Result |
|---|---|
| Upload a valid PDF | Upload successful |
| Upload a valid TXT file | Upload successful |
| Upload a file above 10 MB | Rejected |
| Upload a renamed invalid file | Rejected |
| Open an invalid download link | Access denied |
| Exceed download limit | Access denied |
| Open an expired link | Access denied |
| Automatic cleanup | Expired file removed |

## Limitations

- The current version is designed as an educational demonstration.
- File uploads are limited to 10 MB.
- The application does not include antivirus or malware scanning.
- Download links use a local server address until the application is deployed.
- The application requires persistent storage for uploaded files and its SQLite database.

## Reference

OWASP File Upload Cheat Sheet:

https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

## Author

Interested in Artificial Intelligence, Machine Learning, Python, and secure backend application development.

This project demonstrates my practical implementation of secure file uploads, cryptographic access links, expiration controls, and backend security mechanisms.