const express = require('express');
const router = express.Router();
const docs = require('../config/docs');

router.get('/', (req, res) => {
    res.json(docs);
});

module.exports = router;