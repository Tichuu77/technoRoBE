const express = require("express");
const router = express.Router();
const {
  createBlog,
  updateBlog,
  deleteBlog,
  viewAllBlog,
  viewById,
} = require("../../controllers/customers/blog");
const upload = require("../../utils/multer");


router.post("/create", upload.single("image"), createBlog);
router.put("/update/:id", upload.single("image"), updateBlog);
router.delete("/delete/:id", deleteBlog);
router.get("/viewall", viewAllBlog);
router.get("/view/:id", viewById);

module.exports = router;
