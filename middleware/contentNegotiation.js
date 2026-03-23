// Convert JSON object to XML string
const toXml = (data, rootTag = 'response') => {
    const convert = (obj, tag) => {
        if (Array.isArray(obj)) {
            return obj.map(item => convert(item, 'item')).join('');
        }
        if (obj === null || obj === undefined) {
            return `<${tag}></${tag}>`;
        }
        if (obj instanceof Date) {
            return `<${tag}>${obj.toISOString()}</${tag}>`;
        }
        if (typeof obj === 'object') {
            const inner = Object.entries(obj)
                .map(([key, val]) => convert(val, key))
                .join('');
            return `<${tag}>${inner}</${tag}>`;
        }
        return `<${tag}>${String(obj).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</${tag}>`;
    };
    return `<?xml version="1.0" encoding="UTF-8"?>${convert(data, rootTag)}`;
};

module.exports = (req, res, next) => {
    const accept = req.headers['accept'] || 'application/json';

    // Override res.json to support XML
    const originalJson = res.json.bind(res);
    res.json = (data) => {
        if (accept.includes('application/xml') || accept.includes('text/xml')) {
            res.setHeader('Content-Type', 'application/xml');
            return res.send(toXml(data));
        }
        return originalJson(data);
    };

    next();
};