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
        const commentCollection = client.db("blogsDB").collection("comments");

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

        app.get('/blogs/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await blogCollections.findOne(query);
            res.send(result)
        })
        // POST blog
        app.post('/blogs', async (req, res) => {
            const query = req.body;
            const result = await blogCollections.insertOne(query);
            res.send(result);
        });

        app.post('/wishlist', async (req, res) => {
            const query = req.body;
            const result = await wishList.insertOne(query);
            res.send(result);
        });

        //comment related apis
        app.get('/comments', async (req, res) => {
            const comment = req.body;
            const result = await commentCollection.find(comment).toArray();
            res.send(result);
        });
        app.post('/comments', async (req, res) => {
            const comment = req.body;
            const result = await commentCollection.insertOne(comment);
            res.send(result);
        });

    //      app.get('/plants/email/:email', async (req, res) => {
    //   try {
    //     const email = req.params.email;
    //     const query = { email: email }; // match your DB field 'email'
    //     const plants = await plantsCollection.find(query).toArray(); // get array of plants
    //     res.send(plants);
    //   } catch (error) {
    //     console.error('Error fetching plants by email:', error);
    //     res.status(500).send({ error: 'Failed to fetch plants by email' });
    //   }
    // });

        app.get('/wishlist/:email', async (req, res) => {
            const email = req.params.email
            const query = {userEmail : email};
            const result = await wishList.find(query).toArray();
            res.send(result);
        });

        app.get('/wishlist/:id', async (req, res) => {
            const blogId = req.params.id;
            const query = { blogId: blogId };
            const exists = await wishList.findOne(query);
            res.send({ exists: !!exists });
        });

        app.delete('/wishlist/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await wishList.deleteOne(query);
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
