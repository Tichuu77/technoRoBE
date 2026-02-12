const dotenv = require("dotenv")
dotenv.config()
const express = require("express");
const cors = require("cors");

const connectDB = require("./database/db");
const http = require("http")
const app = express();


app.use(cors({ origin: "*", optionsSuccessStatus: 200 }));
app.use(express.json());



const port = process.env.PORT || 4000;
connectDB();
app.use(express.urlencoded({ extended: true }));

const chatSocket = require("./utils/socketHandler");
const { Server } = require("socket.io")
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// routes
const engineerRoutes =  require("./routes/engineers/index")
const productRoutes =  require("./routes/productRoutes")
const customerRoutes =  require("./routes/customers/index")
const vendorRoutes =  require("./routes/vendors/index")
const notificationRoutes =  require("./routes/notificationRoutes")
const leadResponseRoutes =  require("./routes/leadResponseRoutes")
const adminRoutes =  require("./routes/admins/index")
const manufacturerAuthRoutes =  require("./routes/manufacturer/index")
const chatRoutes=require("./routes/chatRoutes"); 

chatSocket(io);


app.get("/", (req, res) => {
  res.send("Welcome to Service Engineer Application");
});


// product routes
app.use("/api/product", productRoutes)

//chat route
 app.use("/api/chat", chatRoutes);

// notification
app.use("/api/notification", notificationRoutes)

// lead response
app.use("/api/leadResponse", leadResponseRoutes)

// adminRoutes
app.use("/api/admin", adminRoutes)

// vendor routes
app.use("/api/vendor", vendorRoutes)

// engineer routes
app.use("/api/engineer", engineerRoutes)

// manufacturer routes
app.use("/api/manufacturer", manufacturerAuthRoutes)

// customer routes
app.use("/api/customer", customerRoutes)


server.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Socket.IO server ready`);
});



module.exports = { app, server, io };
