const validator = {
    validateEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    validatePassword: (password) => {
        return password && password.length >= 6;
    },

    validateRequired: (fields) => {
        const missing = [];
        for (const [key, value] of Object.entries(fields)) {
            if (value === undefined || value === null || value === '' ||
                (typeof value === 'string' && value.trim() === '')) {
                missing.push(key);
            }
        }
        return missing;
    },

    sanitizeInput: (input) => {
        if (typeof input === 'string') {
            return input.trim();
        }
        return input;
    }
};

module.exports = validator;
