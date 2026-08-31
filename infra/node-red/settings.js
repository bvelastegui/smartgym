module.exports = {
    flowsFile: process.env.FLOWS || 'flows.json',
    uiHost: process.env.UIHOST || "0.0.0.0",
    uiPort: process.env.PORT || 1880,
    credentialSecret: process.env.NODERED_CREDENTIAL_SECRET || false,

    adminAuth: {
        type: "credentials",
        users: [{
            username: process.env.NODERED_ADMIN_USER || "admin",
            password: process.env.NODERED_ADMIN_PASS_HASH || "",
            permissions: "*"
        }]
    },

    httpNodeAuth: {
        user: process.env.NODERED_API_USER || "api_reader",
        pass: process.env.NODERED_API_PASS_HASH || ""
    },

    httpNodeCors: {
        origin: "*",
        methods: "GET,POST,PUT,DELETE,OPTIONS",
        allowedHeaders: "Content-Type,Authorization"
    },

    httpNodeMiddleware: function(req, res, next) {
        // Responde las peticiones preflight OPTIONS antes de que el
        // middleware de autenticación las rechace con 401.
        if (req.method === 'OPTIONS') {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
            return res.sendStatus(204);
        }
        next();
    },

    editorTheme: {
        projects: {
            enabled: false
        }
    }
};
