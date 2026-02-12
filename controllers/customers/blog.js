const Blog = require("../../models/blog");
const uploadToCloudinary = require("../../utils/cloudinary");

const createBlog = async (req, res) => {
  try {
    const { title, author, description } = req.body;
    if (!title || !author || !description) {
      return res.status(400).json({
        status: false,
        message: "All field is required",
      });
    }
    let picture;
    if (req.file) {
      const upload = await uploadToCloudinary(
        req.file.path,
        req.file.originalname,
      );
      picture = upload?.secure_url || upload?.url;
    }

    const create = await Blog.create({
      title,
      author,
      description,
      image: picture,
    });

    res.status(200).json({
      status: true,
      message: "Create a Blog",
      data: create,
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const updateBlog = async (req, res) => {
  try {
    const { title, author, description } = req.body;
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }
    const find = await Blog.findById(id);
    if (!find) {
      return res.status(404).json({
        status: false,
        message: "Id not found",
      });
    }
    if (title) {
      find.title = title;
    }
    if (author) {
      find.author = author;
    }
    if (description) {
      find.description = description;
    }
    if (req.file) {
      const upload = await uploadToCloudinary(
        req.file.path,
        req.file.originalname,
      );
      const picture = upload?.secure_url || upload?.url;
      find.image = picture;
    }

    await find.save();
    res.status(200).json({
      status: true,
      message: "Update the Blog",
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const deleteBlog = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }

    const find = await Blog.findByIdAndDelete(id);
    if (!find) {
      return res.status(404).json({
        status: false,
        message: "Id not found",
      });
    }

    res.status(200).json({
      status: true,
      message: "Delete the Blog",
      data: find,
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const viewAllBlog = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    const totalBlogs = await Blog.countDocuments();

    const blogs = await Blog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    if (blogs.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No blogs found",
        data: [],
      });
    }

    res.status(200).json({
      status: true,
      message: "View all blogs",
      pagination: {
        totalBlogs,
        currentPage: page,
        totalPages: Math.ceil(totalBlogs / limit),
        limit,
      },
      data: blogs,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

const viewById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }
    if (id.length !== 24) {
      return res.status(400).json({
        status: false,
        message: "Id is required",
      });
    }

    const find = await Blog.findById(id);
    if (!find) {
      return res.status(404).json({
        status: false,
        message: "Id not found",
      });
    }

    res.status(200).json({
      status: true,
      message: `View by Id: ${id}`,
      data: find,
    });
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json({
      status: false,
      message: "Server Error",
    });
  }
};

module.exports = { createBlog, updateBlog, deleteBlog, viewAllBlog, viewById };
