const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();
const admin = require("firebase-admin")
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8');
const serviceAccount = JSON.parse(decoded);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const app = express();
const port = process.env.POST || 3000;

// Middleware 
app.use(cors({
  origin: ['http://localhost:5173', 'https://blog-web-6a483.web.app'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@wizweb.koitxup.mongodb.net/?retryWrites=true&w=majority&appName=WIZWEB`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req?.headers?.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized Access' })
  }
  const token = authHeader.split(' ')[1]

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.decoded = decoded;
    next();
  }
  catch (error) {
    return res.status(401).send({ message: 'Unauthorized Access' })
  }
}

const verifyTokenEmail = (req, res, next) => {
  const clientEmail = (req.query.email || req.body.email || req.params.email || '').trim().toLowerCase();
  const tokenEmail = (req.decoded?.email || '').trim().toLowerCase();

  if (clientEmail !== tokenEmail) {
    return res.status(403).send({ message: 'Forbidden Access' });
  }

  next();
};


async function run() {
  try {
    // await client.connect();

    const blogCollections = client.db("blogsDB").collection("blogs");
    const wishList = client.db("blogsDB").collection("wishlist");
    const commentCollection = client.db("blogsDB").collection("comments");
    const newsletterCollection = client.db("blogsDB").collection("newsletter");

    //  GET blogs with optional title query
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
    app.post('/blogs', verifyFirebaseToken, verifyTokenEmail, async (req, res) => {
      const query = req.body;
      const result = await blogCollections.insertOne(query);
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

    app.get('/wishlist/:email', verifyFirebaseToken, async (req, res) => {
      const email = req.params.email
      const query = { userEmail: email };
      const result = await wishList.find(query).toArray();
      res.send(result);
    });

    app.get('/my-wishlist/:id', async (req, res) => {
      const blogId = req.params.id;
      const userEmail = req.query.email;

      if (!userEmail) {
        return res.status(400).send({ exists: false, message: "Missing user email" });
      }
      const query = { blogId: blogId, userEmail: userEmail };
      const exists = await wishList.findOne(query);
      res.send({ exists: !!exists });
    });

    app.post('/wishlist', async (req, res) => {
      const data = req.body;
      const result = await wishList.insertOne(data);
      res.send(result);
    });

    //blog update
    app.put('/blogs/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedBlog = {
        $set: req.body
      };
      const result = await blogCollections.updateOne(filter, updatedBlog, options);
      res.send(result)
    })

    //delete blog from wishlist
    app.delete('/wishlist/:id', verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await wishList.deleteOne(query);
      res.send(result);
    });
     // POST: Add new subscriber
    app.post('/newsletter', async (req, res) => {
      try {
        const { name, email } = req.body;
        if (!name || !email) {
          return res.status(400).json({ message: 'Name and email are required.' });
        }

        const existing = await newsletterCollection.findOne({ email });
        if (existing) {
          return res.status(409).json({ message: 'This email is already subscribed.' });
        }

        const result = await newsletterCollection.insertOne({
          name,
          email,
          subscribedAt: new Date(),
        });

        res.status(201).json({ insertedId: result.insertedId });
      } catch (error) {
        console.error('Error adding subscriber:', error);
        res.status(500).json({ message: 'Internal server error' });
      }
    });

    // GET: Retrieve all subscribers
    app.get('/newsletter', async (req, res) => {
      try {
        const subscribers = await newsletterCollection.find().toArray();
        res.status(200).json(subscribers);
      } catch (error) {
        console.error('Error fetching subscribers:', error);
        res.status(500).json({ message: 'Internal server error' });
      }
    });

    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('Blog post wer is running');
});

app.listen(port, () => {
  console.log(`Blog post server is running on port ${port}`);
});
