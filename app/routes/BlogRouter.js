const express = require('express')
const BlogController = require('../controller/BlogController')
const { userAuth, adminAuth } = require('../middleware/auth')
const router = express.Router()


// blog page
router.get('/blog',userAuth,BlogController.createblogPage)

// create blog
router.post('/blog/create',userAuth,BlogController.blogCreate) 

// get all blogs
router.get('/get/allBlogs',adminAuth,BlogController.blogList) 

// edit blog
router.get('/blog/edit/:id',userAuth,BlogController.updateBlogPage) 
router.post('/blog/update/:id',userAuth,BlogController.updateBlog) 

// delete blog
router.get('/blog/delete/:id',userAuth,BlogController.deleteBlog) 

module.exports = router