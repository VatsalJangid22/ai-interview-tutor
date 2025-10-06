# Interview Tutor Backend

Backend for **Interview Tutor**, an AI-powered platform to help users prepare for technical interviews, manage their resumes, and interact via chat. This project provides the API and server logic for handling users, resumes, chat functionality, and AI-powered interview assistance, fully containerized with Docker for easy deployment.

---

## Project Overview

**Interview Tutor** is designed to help developers and job seekers:  

- Upload and manage resumes  
- View their resumes securely  
- Communicate via chat for interview preparation or feedback  
- Get AI-powered interview guidance and tips  
- Handle authentication and user profiles  

The backend serves data to a frontend React application and manages all business logic, including AI features for smarter interview preparation.

---

## Features

- **User Authentication:**  
  - Register, login, logout  
  - JWT-based authentication with secure tokens  

- **Profile Management:**  
  - View and edit user profile  
  - Follow/unfollow functionality  

- **Resume Handling:**  
  - Upload resumes (PDF)  
  - Secure preview of resumes via API  

- **Chat & AI Functionality:**  
  - Send and receive messages  
  - AI-powered responses for interview practice and guidance  

- **Containerized Deployment:**  
  - Dockerized for production deployment  

---

## Tech Stack

- **Backend:** Node.js, Express.js  
- **Database:** MongoDB with Mongoose, Qdrant (for AI embeddings)  
- **AI:** OpenAI API / AI-assisted chat for interview preparation  
- **Authentication:** JWT (JSON Web Tokens)  
- **Containerization:** Docker  
- **HTTP Client:** Axios for API calls  
- **Environment Management:** dotenv  
