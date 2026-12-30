// Describes each admin section. The list, form, validation, uploads and saving in
// app.js are shared, so adding a field here is all it takes to manage it.
//
// Field options: bn adds an optional Bangla version, saved in "<name>_bn".
// "list" is comma-separated, "lines" has one entry per line; both are saved as arrays.

const published = { name: 'is_published', label: 'Published', type: 'checkbox', help: 'Visitors only see published items.' };
const position = { name: 'sort_order', label: 'Position', type: 'number', help: 'Lower numbers come first.' };
const dates = [
  { name: 'start_date', label: 'Start date', type: 'date', required: true, help: 'The website shows the month and year.' },
  { name: 'end_date', label: 'End date', type: 'date', help: 'Leave empty for "Present".' },
];
const byPosition = [['sort_order', true]];

export const modules = [
  {
    id: 'profile', title: 'Profile', table: 'profiles', single: true,
    fields: [
      { name: 'name', label: 'Name', required: true, max: 120, bn: true },
      { name: 'title', label: 'Professional title', required: true, max: 200, bn: true },
      { name: 'badges', label: 'Badges', type: 'list', bn: true },
      { name: 'availability', label: 'Availability', max: 120, bn: true },
      { name: 'intro', label: 'Short introduction', type: 'textarea', bn: true },
      { name: 'about', label: 'About', type: 'textarea', rows: 8, bn: true, help: 'Leave an empty line between paragraphs.' },
      { name: 'background', label: 'Professional background', type: 'textarea', rows: 6, bn: true },
      { name: 'objectives', label: 'Career objectives', type: 'textarea', bn: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'tel', pattern: '\\+?[0-9 \\(\\)\\-]{5,30}', help: 'Digits, spaces, brackets and dashes, such as +880 1303-424012.' },
      { name: 'location', label: 'Location', max: 120, bn: true },
      { name: 'avatar_path', label: 'Profile photo', type: 'file', bucket: 'images', folder: 'profile' },
      { name: 'resume_path', label: 'CV', type: 'file', bucket: 'documents', folder: 'resume' },
    ],
  },
  {
    id: 'projects', title: 'Projects', one: 'project', table: 'projects', name: 'title', order: byPosition, count: true, gallery: true,
    columns: [['category_id', 'Category']],
    fields: [
      { name: 'title', label: 'Title', required: true, max: 160, bn: true },
      { name: 'slug', label: 'Page address', type: 'slug', from: 'title', required: true },
      { name: 'category_id', label: 'Category', type: 'relation', table: 'project_categories', required: true },
      { name: 'label', label: 'Label above the title', max: 80, bn: true },
      { name: 'summary', label: 'Card description', type: 'textarea', required: true, max: 1000, bn: true, help: 'Use **two stars** for bold text.' },
      { name: 'body', label: 'Full description', type: 'markdown', bn: true, folder: 'projects' },
      { name: 'technologies', label: 'Technologies', type: 'list', bn: true },
      { name: 'thumbnail_path', label: 'Thumbnail', type: 'file', bucket: 'images', folder: 'projects' },
      { name: 'thumbnail_alt', label: 'Thumbnail description', max: 300, bn: true, help: 'For people who use a screen reader.' },
      { name: 'live_url', label: 'Live demo address', type: 'url' },
      { name: 'repo_url', label: 'GitHub address', type: 'url' },
      { name: 'is_featured', label: 'Featured', type: 'checkbox' },
      position, published,
    ],
  },
  {
    id: 'project-categories', title: 'Project categories', one: 'project category', table: 'project_categories', name: 'name', order: byPosition,
    fields: [
      { name: 'name', label: 'Name', required: true, max: 80, bn: true },
      { name: 'slug', label: 'Short name', type: 'slug', from: 'name', required: true },
      position,
    ],
  },
  {
    id: 'skills', title: 'Skills', one: 'skill', table: 'skills', name: 'name', select: '*, skill_categories(sort_order)', order: [['skill_categories(sort_order)', true], ['sort_order', true]], count: true,
    columns: [['category_id', 'Category'], ['level', 'Level']],
    fields: [
      { name: 'name', label: 'Name', required: true, max: 80, bn: true },
      { name: 'category_id', label: 'Category', type: 'relation', table: 'skill_categories', required: true },
      { name: 'level', label: 'Level', type: 'select', options: [['', 'Not shown'], ['basic', 'Basic'], ['working', 'Working'], ['advanced', 'Advanced'], ['expert', 'Expert']] },
      position, published,
    ],
  },
  {
    id: 'skill-categories', title: 'Skill categories', one: 'skill category', table: 'skill_categories', name: 'name', order: byPosition,
    fields: [{ name: 'name', label: 'Name', required: true, max: 80, bn: true }, position],
  },
  {
    id: 'strengths', title: 'Core strengths', one: 'strength', table: 'strengths', name: 'title', order: byPosition,
    fields: [
      { name: 'title', label: 'Title', required: true, max: 120, bn: true },
      { name: 'description', label: 'Description', type: 'textarea', required: true, max: 600, bn: true },
      position, published,
    ],
  },
  {
    id: 'experience', title: 'Experience', one: 'job', table: 'experiences', name: 'company', order: [['start_date', false]], count: true,
    columns: [['job_title', 'Job title'], ['start_date', 'Start'], ['end_date', 'End']],
    fields: [
      { name: 'company', label: 'Company', required: true, max: 160, bn: true },
      { name: 'job_title', label: 'Job title', required: true, max: 160, bn: true },
      ...dates,
      { name: 'description', label: 'Description', type: 'textarea', rows: 6, bn: true, help: 'Leave an empty line between paragraphs.' },
      { name: 'responsibilities', label: 'Responsibilities', type: 'lines', bn: true, help: 'One on each line.' },
      published,
    ],
  },
  {
    id: 'education', title: 'Education', one: 'education entry', table: 'education', name: 'institution', order: [['start_date', false]],
    columns: [['degree', 'Degree'], ['start_date', 'Start'], ['end_date', 'End']],
    fields: [
      { name: 'institution', label: 'Institution', required: true, max: 200, bn: true },
      { name: 'degree', label: 'Degree', required: true, max: 200, bn: true },
      ...dates,
      { name: 'description', label: 'Description', type: 'textarea', bn: true },
      published,
    ],
  },
  {
    id: 'certifications', title: 'Certifications', one: 'certification', table: 'certifications', name: 'title', order: [['issue_date', false]],
    columns: [['issuer', 'Issuer'], ['issue_date', 'Issued']],
    fields: [
      { name: 'title', label: 'Certificate title', required: true, max: 200, bn: true },
      { name: 'issuer', label: 'Issuing organization', required: true, max: 160 },
      { name: 'issue_date', label: 'Issue date', type: 'date', required: true },
      { name: 'credential_url', label: 'Verification address', type: 'url' },
      { name: 'image_path', label: 'Certificate image', type: 'file', bucket: 'images', folder: 'certifications' },
      { name: 'document_path', label: 'Certificate PDF', type: 'file', bucket: 'documents', folder: 'certifications' },
      published,
    ],
  },
  {
    id: 'testimonials', title: 'Testimonials', one: 'testimonial', table: 'testimonials', name: 'client_name', order: byPosition,
    columns: [['rating', 'Rating']],
    fields: [
      { name: 'client_name', label: 'Client name', required: true, max: 120 },
      { name: 'client_role', label: 'Job title and company', max: 160, bn: true },
      { name: 'quote', label: 'Feedback', type: 'textarea', required: true, max: 2000, bn: true },
      { name: 'rating', label: 'Rating, 1 to 5', type: 'number', required: true, min: 1, max: 5 },
      { name: 'avatar_path', label: 'Photo', type: 'file', bucket: 'images', folder: 'testimonials' },
      position, published,
    ],
  },
  {
    id: 'blog', title: 'Blog posts', one: 'blog post', table: 'blog_posts', name: 'title', order: [['created_at', false]], count: true,
    columns: [['published_at', 'Publish date']],
    fields: [
      { name: 'title', label: 'Title', required: true, max: 200, bn: true },
      { name: 'slug', label: 'Page address', type: 'slug', from: 'title', required: true },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, max: 500, bn: true },
      { name: 'body', label: 'Post', type: 'markdown', required: true, max: 100000, bn: true, folder: 'blog' },
      { name: 'cover_path', label: 'Cover image', type: 'file', bucket: 'images', folder: 'blog' },
      { name: 'cover_alt', label: 'Cover image description', max: 300 },
      { name: 'tags', label: 'Tags', type: 'list' },
      { name: 'published_at', label: 'Publish date', type: 'datetime', help: 'Leave empty to use the moment you publish. A future date schedules the post.' },
      published,
    ],
  },
  {
    id: 'messages', title: 'Messages', one: 'message', table: 'contact_messages', name: 'subject', order: [['created_at', false]], count: true, messages: true,
    columns: [['name', 'From'], ['created_at', 'Received'], ['is_read', 'Status']],
    fields: [],
  },
  {
    id: 'social', title: 'Social links', one: 'social link', table: 'social_links', name: 'platform', order: byPosition,
    columns: [['url', 'Address']],
    fields: [
      { name: 'platform', label: 'Platform', type: 'select', required: true, options: [['', 'Choose one'], ['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['twitter', 'X (Twitter)'], ['youtube', 'YouTube'], ['medium', 'Medium'], ['stack-overflow', 'Stack Overflow'], ['website', 'Website']] },
      { name: 'url', label: 'Address', type: 'url', required: true },
      position, published,
    ],
  },
  {
    id: 'settings', title: 'Website settings', table: 'site_settings', single: true,
    fields: [
      { name: 'site_title', label: 'Browser and search title', required: true, max: 120, bn: true },
      { name: 'meta_description', label: 'Search description', type: 'textarea', required: true, max: 320, bn: true },
      { name: 'share_image_path', label: 'Image for shared links', type: 'file', bucket: 'images', folder: 'site' },
      { name: 'projects_eyebrow', label: 'Projects: small heading', max: 120, bn: true },
      { name: 'projects_heading', label: 'Projects: heading', max: 120, bn: true },
      { name: 'projects_intro', label: 'Projects: introduction', type: 'textarea', bn: true },
      { name: 'contact_eyebrow', label: 'Contact: small heading', max: 120, bn: true },
      { name: 'contact_heading', label: 'Contact: heading', max: 120, bn: true },
      { name: 'contact_intro', label: 'Contact: introduction', type: 'textarea', bn: true },
      { name: 'show_qa_lab', label: 'Show the QA Lab section', type: 'checkbox' },
      { name: 'show_strengths', label: 'Show core strengths', type: 'checkbox' },
      { name: 'show_certifications', label: 'Show certifications', type: 'checkbox', help: 'Empty sections stay hidden either way.' },
      { name: 'show_testimonials', label: 'Show testimonials', type: 'checkbox' },
      { name: 'show_blog', label: 'Show the blog', type: 'checkbox' },
    ],
  },
];
