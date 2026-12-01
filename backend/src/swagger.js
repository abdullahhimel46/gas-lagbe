import swaggerJsdoc from 'swagger-jsdoc';

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Gas Delivery API',
            version: '1.0.0',
            description: 'LPG Gas Delivery, Godown Inventory & Rider Management API',
        },
        servers: [
            {
                url: 'http://localhost:5000',
                description: 'Local Server',
            },
            // Vercel-এ ডিপ্লয় করার পর আপনার লাইভ URL এখানে যোগ করতে পারবেন
        ],
    },
    apis: ['./src/index.js', './src/routes/*.js'], // যেসব ফাইলে API ডকুমেন্টেশন থাকবে
};

export const swaggerSpec = swaggerJsdoc(options);