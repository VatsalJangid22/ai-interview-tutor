const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const connectDB = require("./db/mongodb.js");
const authRoutes = require('./routes/authRouter.js');
const uploadRoutes = require('./routes/uploadRouter.js')
const generateRoutes = require('./routes/generateRoutes.js');
const chatRoutes = require("./routes/chatRoutes.js");
const viewResumeRoute = require("./routes/viewResumeRoute.js");

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(cookieParser());
app.use(express.json());

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/uploads', express.static('uploads'));
app.use('/api/generate', generateRoutes);
app.use('/api', chatRoutes);
app.use('/api', viewResumeRoute);

// 404 handler for unknown routes
app.use((req, res, next) => {
    res.status(404).json({ message: 'Route not found' });
});

// Centralized error handler (must have 4 args)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    if (res.headersSent) return; 
    const statusCode = err.status || err.statusCode || 500;
    const message = err.message || 'Internal server error';
    const details = process.env.NODE_ENV === 'production' ? undefined : err.stack;
    res.status(statusCode).json({ message, error: details });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    console.log(`Backend running on port ${PORT}`);
    await connectDB();
});
