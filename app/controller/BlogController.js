const Blog = require('../model/blog')


class BlogController{

    async createblogPage(req, res) {
        res.render('Create_blog', {
            title: 'Create Blog Page',
            message: req.flash('message'),
            user: req.user
        })
    }

    async blogCreate(req, res) {
        try {
            const { title, author, subtitle, content } = req.body

            if (!title || !author || !subtitle || !content) {
                req.flash('message', 'All input fields required')
                return res.redirect('/blog')
            }
            const blogData = new Blog({
                title, author, subtitle, content,
            })

            if (req.file) {
                blogData.image = req.file.path
            }

            const savedBlog = await blogData.save();
            if (savedBlog) {
                req.flash('message', 'Blog submitted for approval')
                res.redirect('/blog')
            }

        }
        catch (error) {
            console.log(error)
        }
    }

    async blogList(req,res){
        try{
            const blogs = await Blog.find()
            res.render('BlogList',{
                title:'Blog List',
                message: req.flash('message'),
                blogs,
            })
        }catch(error){
            console.log(error)
        }
    }


    async updateBlogPage(req, res) {
        try {
            const blogData = await Blog.findById(req.params.id);
            
            if(blogData){
            res.render('Blog_edit', {
                title: 'Blog Update Page',
                message: req.flash('message'),
                blogData
            })
            }

        }
        catch (error) {
            console.log(error);        
        }
    }

    async updateBlog(req, res) {
        try {

            const id = req.params.id;
            const blogData = await Blog.findById(id);

            if(blogData.image)
            {
                const BlogImageName = path.basename(blogData.image)
                const BlogImagePath = path.join(__dirname,"../../uploads",BlogImageName)

                fs.unlink(BlogImagePath, (error) => {
                    if(error)
                    {
                        console.log("Failed to delete image")
                    }
                    else
                    {
                        console.log("Image Deleted sucessfully")
                    }
                })

                if(req.file)
                {
                    blogData.image = req.file.path
                    await Blog.save()
                }

                if(await Blog.findByIdAndUpdate(id,req.body))
                {
                    req.flash('message',"Data updated successfully")
                    res.redirect('/user-dashboard')
                }

            }


            res.redirect('/get/allBlogs');

        } catch (error) {
            console.log(error);
        }
    }


    async deleteBlog(req, res) {
        try {

            const id = req.params.id;
            const blogData = await Blog.findById(id);
            if (!blogData) {
                res.redirect('/');
            }

            


        } catch (error) {
            console.log(error);
        }
    }

}

module.exports = new BlogController()