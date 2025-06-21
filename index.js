const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.POST || 3000;

//middleware 
app.use(cors());
app.use(express.json())

app.get('/', (req, res)=>{
    res.send('Blog post cooking')
})

app.listen(port, ()=>{
    console.log(`Blog post server is running on port ${port}`)
})