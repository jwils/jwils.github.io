---
title: "Displaying a S3 Bucket as Nested Directories in Rails"
date: 2013-01-02
permalink: "2013/01/02/displaying-s3-bucket-as-nested-directories-in-rails"
tags: ["Rails", "WCAI"]
description: "The component of the app I am currently working on for WCAI, researchers need to be able to download data files. Many of these files are more"
---

The component of the app I am currently working on for WCAI, researchers need to be able to download data files. Many of these files are more than a gigabyte in length. After deciding to store the files on S3, it was important to create a secure and easy to use interface to access and download these files.

Here is the files model I created to treat files stored on aws the same as things stored in the database.

```ruby
class ProjectFile
  attr_accessor :children, :size, :path

  EXT_MAP =  {
      'xls'  => :xls,
      'xlsx' => :xls,
      'doc'  => :doc,
      'docx' => :doc,
      'zip'  => :zip,
      'txt'  => :txt,
      'pdf'  => :pdf,
      'sql'  => :sql,
  }

  def self.find_by_project_name(name)
    project_files = self.files.all({:prefix => name})
    output_files = Hash.new
    file_lookup = Hash.new
    root = nil

    project_files.each do |project_file|
      file_lookup[project_file.key] = convert(project_file)
    end

     file_lookup.values.each do |project_file|
      if project_file.parent_name.nil?
        root = project_file
      else
        parent = file_lookup[project_file.parent_name]
        parent.children ||= []
        parent.children  << project_file
      end
     end
    return root
  end

  def self.find_link_by_name(name)
    fog_file = self.files.get(name)
    expiration = Time.now + 60.seconds
    fog_file.url(expiration)
  end

  def self.convert(fog_file)
    file = ProjectFile.new
    file.size = fog_file.content_length
    file.path = fog_file.key
    file.children = nil
    return file
  end

  def self.files
    FOG_STORAGE.directories.get(Settings.aws_bucket).files
  end

  def extension
    ext = self.path[path.rindex(/\./) + 1..-1]
    EXT_MAP[ext]
  end

  def extension_css
    unless extension.nil?
      extension.to_s
    else
      "default"
    end
  end

  def file_name
    parent_index = path.rindex(/\//,-2)
    if parent_index.nil?
      path
    else
      path[parent_index +1..-1]
    end
  end

  def parent_name
    parent_index = path.rindex(/\//,-2)
    if parent_index.nil?
      nil
    else
      path[0..parent_index]
    end
  end

  def is_directory?
    not children.nil?
  end

  def str_size
      if size > 1024 * 1024 * 1024
        "%0.0f GB" % (size / (1024 * 1024 * 1024))
      elsif size > 1024 * 1024
        "%0.0f MB" % (size / (1024 * 1024 ))
      else
        "%0.0f KB" % (size / 1024)
      end
  end
end
```

Files are displayed to uses using a tutorial on [collapse tree for file structures](http://homework.nwsnet.de/releases/ea21/). A simple helper function converts the data structure to the proper nested list explained in this example.
