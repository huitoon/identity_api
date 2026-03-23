const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const identityRoutes = require('./routes/identityRoutes');
const contextRoutes = require('./routes/contextRoutes');
const resolveRoutes = require('./routes/resolveRoutes');
const thirdPartyRoutes = require('./routes/thirdPartyRoutes');
const consentRoutes = require('./routes/consentRoutes');
const contentNegotiation = require('./middleware/contentNegotiation');
const docsRoutes = require('./routes/docsRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend
app.use(express.static('public'));

// Content negotiation
app.use(contentNegotiation);

// api/docs endpoint
app.use('/api/docs', docsRoutes);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/identities', identityRoutes);
app.use('/api/contexts', contextRoutes);
app.use('/api/resolve', resolveRoutes);
app.use('/api/third-parties', thirdPartyRoutes);
app.use('/api/consents', consentRoutes);

// Test route
app.get('/', (req, res) => {
    res.json({ message: 'Identity API is running' });
});

// 404 handler - route not found
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something went wrong', error: err.message });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = app;