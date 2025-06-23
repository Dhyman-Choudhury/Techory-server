const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.POST || 3000;

// Middleware 
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@wizweb.koitxup.mongodb.net/?retryWrites=true&w=majority&appName=WIZWEB`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        await client.connect();

        const blogCollections = client.db("blogsDB").collection("blogs");
        const wishList = client.db("blogsDB").collection("wishlist");

        // ✅ GET blogs with optional title query
        app.get('/blogs', async (req, res) => {
            const { title } = req.query;
            let query = {};
            if (title) {
                query.title = { $regex: title, $options: 'i' };
            }
            const result = await blogCollections.find(query).toArray();
            res.send(result);
        });

       

        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // await client.close();
    }
}
run().catch(console.dir);

app.get('/', (req, res) => {
    res.send('Blog post cooking');
});

app.listen(port, () => {
    console.log(`Blog post server is running on port ${port}`);
});
