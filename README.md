# Portify

## Description

Portify is a full-stack MERN portfolio builder that helps users create, customize, publish, and share professional portfolio websites. Users can manage projects, skills, experience, education, and personal details through a dashboard and generate a public portfolio link that can be shared with recruiters and clients.

The platform also includes an AI-powered writing assistant that helps users generate professional portfolio descriptions and summaries.

---

## Problem Statement

Creating a professional portfolio website requires technical knowledge and development skills. Portify solves this problem by providing an easy-to-use platform where users can build and publish portfolios without creating a website from scratch.

---

## Features

### User Features

- User Registration and Login
- Secure Authentication
- Portfolio Creation and Editing
- Custom Portfolio Sections
- Skills Management
- Experience Management
- Education Management
- Projects Showcase
- Public Portfolio Links
- Contact Form
- Portfolio Sharing
- Portfolio Visibility Controls
- Portfolio Analytics Dashboard
- Ratings and Reviews

### AI Features

- AI Writing Assistant
- AI-Generated Professional Bio
- AI Profile Summary Suggestions
- AI Content Enhancement
- Multiple Writing Tones

### Admin Features

- Admin Dashboard
- User Management
- Portfolio Monitoring
- Message Management

---

## Technology Stack

### Frontend

- React.js
- Vite
- React Router
- CSS

### Backend

- Node.js
- Express.js

### Database

- MongoDB Atlas
- Mongoose

### Deployment

- Vercel

---

## Project Architecture

```text
Portify
│
├── client
│   ├── src
│   ├── components
│   ├── pages
│   └── styles
│
├── server
│   ├── config
│   ├── middleware
│   ├── models
│   ├── routes
│   └── utils
│
└── MongoDB Atlas
```

---

## Installation

### Clone Repository

```bash
git clone https://github.com/ShivaniPunna1108/portify.git
```

### Frontend Setup

```bash
cd client
npm install
npm run dev
```

### Backend Setup

```bash
cd server
npm install
npm run dev
```

---

## Environment Variables

Create a `.env` file inside the server folder.

```env
MONGO_URI=
JWT_SECRET=
EMAIL_USER=
EMAIL_PASS=
CLIENT_URL=
GEMINI_API_KEY=
```

---

## Running the Application

### Start Backend

```bash
cd server
npm run dev
```

### Start Frontend

```bash
cd client
npm run dev
```

---

## Live Demo

https://portify-eta-ochre.vercel.app

---

## Testing

The following workflows were tested:

- User Registration
- User Login
- Portfolio Creation
- Portfolio Updating
- Public Portfolio Access
- Contact Form Submission
- AI Writing Assistant
- API Responses
- MongoDB Operations

---

## Known Limitations

- AI features depend on API availability.
- Email functionality requires valid SMTP credentials.
- Additional portfolio themes are planned for future releases.

---

## AI Development Experience (Code0)

During development, I used CodeZero to review and improve different parts of the application.

### Tasks Performed

1. Reviewed Landing.jsx and received suggestions for performance and maintainability improvements.
2. Reviewed Express API routes and received suggestions for validation and error handling.
3. Reviewed MongoDB schemas and received recommendations for validation improvements.
4. Reviewed overall code quality and project structure.
5. Generated testing and debugging recommendations.
6. Used CodeZero while developing and reviewing the AI Writing Assistant feature.

### Independent Verification

All suggestions provided by CodeZero were manually reviewed and verified before implementation.

---

## Future Enhancements

- Additional Portfolio Themes
- Resume Builder
- Enhanced AI Assistance
- Portfolio Templates
- Advanced Portfolio Analytics

---

## Author

**Punna Shivani**

Software Developer Intern Assessment Submission
