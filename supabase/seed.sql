-- Starting content: what the static site showed before it moved to Supabase.
-- Run once, after the three migration files. It stops if content already exists.

begin;

do $$
begin
  if exists (select 1 from public.profiles) then
    raise exception 'The database already has content, so nothing was changed.';
  end if;
end;
$$;

insert into public.profiles (name, title, title_bn, badges, badges_bn, availability, availability_bn, about, about_bn, background, background_bn, email, phone, location, location_bn, avatar_path, resume_path) values
  ('Amran Muhammad',
   'Senior QA Automation Engineer with a full-stack background', 'ফুল-স্ট্যাক অভিজ্ঞতাসম্পন্ন সিনিয়র কিউএ অটোমেশন ইঞ্জিনিয়ার',
   array['Playwright', 'Automation', 'Full-stack']::text[],
   array['Playwright', 'অটোমেশন', 'ফুল-স্ট্যাক']::text[],
   'Available for high-impact projects', 'গুরুত্বপূর্ণ প্রকল্পের জন্য উপলব্ধ',
   'I am a Senior Software QA Engineer at Appifylab, leveraging my background as a Full-Stack Web Developer to bring a unique, comprehensive perspective to quality assurance.

I specialize in designing, architecting, and implementing robust automated testing solutions for high-traffic SaaS products like EzyCourse. Utilizing Playwright, I create intuitive, responsive, and reliable automated tests for E2E, cross-browser, and API functionality, integrating them into our CI/CD pipeline.

My development experience allows me to proactively identify architectural risks and potential defects early in the SDLC, write exceptionally clean and testable automation code, and collaborate deeply with engineering teams. I champion modern development and testing practices, continuously mentor junior team members, and am dedicated to ensuring the deployment of scalable, high-quality, and reliable web solutions from concept to production.', 'আমি AppifyLab-এ সিনিয়র সফটওয়্যার কিউএ ইঞ্জিনিয়ার। ফুল-স্ট্যাক ওয়েব ডেভেলপার হিসেবে আমার অভিজ্ঞতা মান নিশ্চিতকরণে একটি স্বতন্ত্র ও সামগ্রিক দৃষ্টিভঙ্গি এনে দেয়।

EzyCourse-এর মতো উচ্চ ট্রাফিক SaaS পণ্যের জন্য শক্তিশালী স্বয়ংক্রিয় টেস্টিং সমাধান ডিজাইন, আর্কিটেকচার ও বাস্তবায়নে আমি বিশেষজ্ঞ। Playwright ব্যবহার করে E2E, ক্রস-ব্রাউজার ও API-এর নির্ভরযোগ্য স্বয়ংক্রিয় পরীক্ষা তৈরি করি এবং সেগুলো CI/CD পাইপলাইনে যুক্ত করি।

আমার ডেভেলপমেন্ট অভিজ্ঞতা SDLC-এর শুরুতেই আর্কিটেকচারগত ঝুঁকি ও সম্ভাব্য ত্রুটি শনাক্ত করতে, পরিচ্ছন্ন ও পরীক্ষাযোগ্য অটোমেশন কোড লিখতে এবং ইঞ্জিনিয়ারিং দলের সঙ্গে গভীরভাবে কাজ করতে সাহায্য করে। আধুনিক ডেভেলপমেন্ট ও টেস্টিং চর্চা, জুনিয়রদের মেন্টরিং এবং ধারণা থেকে প্রোডাকশন পর্যন্ত মানসম্মত ও নির্ভরযোগ্য সমাধান নিশ্চিত করাই আমার লক্ষ্য।',
   'Experienced in all phases of the Software Development and Quality Assurance Lifecycle (SDLC/SQALC), including planning, automated testing, debugging, and continuous integration. I specialize in designing and implementing innovative, tailored quality solutions—from comprehensive test strategies to reliable automation frameworks using Playwright—that help businesses across various industries achieve their objectives for product reliability and performance.

My proficiency extends to advanced programming tools and frameworks, backed by a strong foundation in mathematics, algorithms, and data-processing logic. This deep technical understanding enables me to not only execute complex testing but also to proactively analyze codebase structure and build resilient, scalable automation code.', 'পরিকল্পনা, স্বয়ংক্রিয় পরীক্ষা, ডিবাগিং ও কন্টিনিউয়াস ইন্টিগ্রেশনসহ সফটওয়্যার ডেভেলপমেন্ট এবং কোয়ালিটি অ্যাস্যুরেন্স লাইফসাইকেলের সব ধাপে আমার অভিজ্ঞতা রয়েছে। Playwright-ভিত্তিক নির্ভরযোগ্য অটোমেশন ফ্রেমওয়ার্ক থেকে পূর্ণাঙ্গ টেস্ট কৌশল পর্যন্ত ব্যবসার প্রয়োজন অনুযায়ী মানসম্মত সমাধান তৈরি করি।

উন্নত প্রোগ্রামিং টুল ও ফ্রেমওয়ার্কের পাশাপাশি গণিত, অ্যালগরিদম এবং ডেটা প্রসেসিং লজিকে আমার শক্ত ভিত্তি রয়েছে। এই কারিগরি জ্ঞান জটিল পরীক্ষা পরিচালনা, কোডবেস বিশ্লেষণ এবং স্থিতিশীল ও স্কেলযোগ্য অটোমেশন কোড তৈরিতে সহায়তা করে।',
   'amran8258@gmail.com',
   '+880 1303-424012',
   'Sylhet, Bangladesh', 'সিলেট, বাংলাদেশ',
   'assets/img/amran-v1234.webp',
   'assets/MD_Amran_CV.pdf');

insert into public.site_settings (site_title, site_title_bn, meta_description, share_image_path, projects_eyebrow, projects_eyebrow_bn, projects_heading, projects_heading_bn, projects_intro, projects_intro_bn, contact_eyebrow, contact_eyebrow_bn, contact_heading, contact_heading_bn, contact_intro, contact_intro_bn) values
  ('Amran Muhammad | Senior QA Automation Engineer',
   'আমরান মুহাম্মদ | সিনিয়র কিউএ অটোমেশন ইঞ্জিনিয়ার',
   'Amran Muhammad is a Senior QA Automation Engineer in Sylhet, Bangladesh. Playwright E2E, API and cross-browser testing, backed by full-stack development experience.',
   'assets/img/social-preview.jpg',
   'Selected work · 10 live projects', 'নির্বাচিত কাজ · ১০টি লাইভ প্রজেক্ট',
   'Projects I have built_', 'আমার তৈরি প্রজেক্ট_',
   'SaaS platforms, business tools and web experiences I have built or contributed to. Every project is live, so you can try it yourself.', 'আমার তৈরি বা অবদান রাখা SaaS প্ল্যাটফর্ম, ব্যবসায়িক টুল ও ওয়েব প্রজেক্ট। প্রতিটি প্রজেক্ট লাইভ, তাই নিজেই ব্যবহার করে দেখতে পারেন।',
   'Let’s build reliable products', 'চলুন নির্ভরযোগ্য প্রোডাক্ট তৈরি করি',
   'Need a QA partner or product engineer?_', 'কিউএ পার্টনার বা প্রোডাক্ট ইঞ্জিনিয়ার প্রয়োজন?_',
   'Send me a message here, or reach me directly by email or phone.', 'এখানে বার্তা পাঠান, অথবা সরাসরি ইমেইল বা ফোনে যোগাযোগ করুন।');

insert into public.social_links (platform, url, sort_order, is_published) values
  ('github', 'https://github.com/amran-muhammad', 10, true),
  ('linkedin', 'https://www.linkedin.com/in/md-amran-1ba14a143/', 20, true),
  ('facebook', 'https://www.facebook.com/mohammed.amran.58/', 30, true),
  ('instagram', 'https://www.instagram.com/amran._.muhammad/', 40, true);

insert into public.strengths (title, title_bn, description, description_bn, sort_order, is_published) values
  ('Quality-first engineering', 'কোয়ালিটি-ফার্স্ট ইঞ্জিনিয়ারিং', 'Designing resilient QA systems that catch issues before they reach production and reduce release risk.', 'এমন নির্ভরযোগ্য কিউএ ব্যবস্থা তৈরি করি যা প্রোডাকশনের আগেই সমস্যা শনাক্ত করে এবং রিলিজ ঝুঁকি কমায়।', 10, true),
  ('Automation architecture', 'অটোমেশন আর্কিটেকচার', 'Building scalable Playwright-based test ecosystems for E2E, API, and cross-browser validation.', 'E2E, API এবং ক্রস-ব্রাউজার যাচাইয়ের জন্য স্কেলযোগ্য Playwright-ভিত্তিক টেস্ট ব্যবস্থা তৈরি করি।', 20, true),
  ('Full-stack awareness', 'ফুল-স্ট্যাক ধারণা', 'Bridging frontend, backend, and deployment realities to create smarter, more testable web applications.', 'আরও কার্যকর ও পরীক্ষাযোগ্য ওয়েব অ্যাপ তৈরিতে ফ্রন্টএন্ড, ব্যাকএন্ড ও ডেপ্লয়মেন্টের বাস্তবতা একত্র করি।', 30, true),
  ('Team enablement', 'দলের সক্ষমতা বৃদ্ধি', 'Mentoring junior engineers and fostering a quality mindset across product, QA, and engineering teams.', 'জুনিয়র ইঞ্জিনিয়ারদের মেন্টর করি এবং প্রোডাক্ট, কিউএ ও ইঞ্জিনিয়ারিং দলে মানসম্মত কাজের সংস্কৃতি গড়ে তুলি।', 40, true);

insert into public.skill_categories (name, name_bn, sort_order) values
  ('QA & testing', 'কিউএ ও টেস্টিং', 10),
  ('Backend', 'ব্যাকএন্ড', 20),
  ('Frontend', 'ফ্রন্টএন্ড', 30),
  ('Databases', 'ডেটাবেস', 40),
  ('AI integration', 'এআই ইন্টিগ্রেশন', 50),
  ('DevOps & cloud', 'ডেভঅপস ও ক্লাউড', 60);

-- Levels come from the percentages on the old site: 80 and up is advanced, 60 to 79 is
-- working, below 60 is basic. Skills that had no percentage have no level yet.
insert into public.skills (category_id, name, level, sort_order, is_published)
select c.id, s.name, s.level, s.sort_order, true
from (values
  ('QA & testing', 'Playwright', 'advanced', 10),
  ('QA & testing', 'E2E testing', null, 20),
  ('QA & testing', 'API testing', null, 30),
  ('QA & testing', 'Cross-browser testing', null, 40),
  ('QA & testing', 'Performance testing', null, 50),
  ('QA & testing', 'Test planning', null, 60),
  ('QA & testing', 'CI/CD pipelines', null, 70),
  ('Backend', 'Node.js', 'working', 10),
  ('Backend', 'AdonisJS', 'working', 20),
  ('Backend', 'Express.js', 'working', 30),
  ('Backend', 'PHP', 'advanced', 40),
  ('Backend', 'Laravel', 'advanced', 50),
  ('Backend', 'Python', 'advanced', 60),
  ('Backend', 'ERPNext', 'working', 70),
  ('Frontend', 'JavaScript', 'advanced', 10),
  ('Frontend', 'HTML5', 'advanced', 20),
  ('Frontend', 'CSS3', 'working', 30),
  ('Frontend', 'React', 'basic', 40),
  ('Frontend', 'Vue.js', 'working', 50),
  ('Frontend', 'Nuxt.js', 'working', 60),
  ('Frontend', 'Angular', 'working', 70),
  ('Frontend', 'Ionic', null, 80),
  ('Frontend', 'Flutter', 'basic', 90),
  ('Databases', 'PostgreSQL', null, 10),
  ('Databases', 'MySQL', 'advanced', 20),
  ('Databases', 'MongoDB', 'advanced', 30),
  ('Databases', 'pgvector', null, 40),
  ('Databases', 'Pinecone', null, 50),
  ('AI integration', 'OpenAI API', null, 10),
  ('AI integration', 'Claude API', null, 20),
  ('AI integration', 'RAG pipelines', null, 30),
  ('AI integration', 'Vector search', null, 40),
  ('DevOps & cloud', 'Docker', null, 10),
  ('DevOps & cloud', 'AWS', null, 20),
  ('DevOps & cloud', 'Azure', null, 30),
  ('DevOps & cloud', 'GCP', null, 40),
  ('DevOps & cloud', 'Git', null, 50)
) as s (category, name, level, sort_order)
join public.skill_categories c on c.name = s.category;

insert into public.project_categories (slug, name, name_bn, sort_order) values
  ('saas', 'SaaS', null, 10),
  ('tools', 'Tools', 'টুলস', 20),
  ('experiences', 'Experiences', 'এক্সপেরিয়েন্স', 30),
  ('commerce', 'Commerce', 'কমার্স', 40);

insert into public.projects (category_id, slug, title, title_bn, label, label_bn, summary, summary_bn, technologies, technologies_bn, thumbnail_path, thumbnail_alt, live_url, is_featured, sort_order, is_published)
select c.id, p.slug, p.title, p.title_bn, p.label, p.label_bn, p.summary, p.summary_bn, p.technologies, p.technologies_bn, p.thumbnail_path, p.thumbnail_alt, p.live_url, p.is_featured, p.sort_order, true
from (values
  ('experiences', 'amran-tv', 'Amran TV', null, 'Global Live TV', 'বিশ্বব্যাপী লাইভ টিভি',
   'Browse and watch live television channels from different countries with fast search, country and category filters, and an immersive full-screen player.',
   'দ্রুত সার্চ, দেশ ও ক্যাটাগরি ফিল্টার এবং পূর্ণস্ক্রিন প্লেয়ারে বিভিন্ন দেশের লাইভ টেলিভিশন চ্যানেল দেখুন।',
   array['Live Streaming', 'Global Channels', 'Responsive UI']::text[], array['লাইভ স্ট্রিমিং', 'বিশ্বব্যাপী চ্যানেল', 'রেসপনসিভ ইউআই']::text[],
   'assets/img/projects/amrantv.webp', 'Amran TV channel list and player', 'https://amran-muhammad.github.io/amrantv/', false, 10),
  ('experiences', 'reelvault', 'ReelVault', null, 'Streaming Experience', 'স্ট্রিমিং এক্সপেরিয়েন্স',
   'A Netflix-inspired public-domain movie library with genre browsing, featured titles, search, and a personal watchlist.',
   'Netflix-অনুপ্রাণিত পাবলিক-ডোমেইন মুভি লাইব্রেরি, যেখানে জঁরা ব্রাউজিং, ফিচার্ড মুভি, সার্চ ও ব্যক্তিগত ওয়াচলিস্ট রয়েছে।',
   array['JavaScript', 'Movie Discovery', 'Responsive UI']::text[], array['JavaScript', 'মুভি ডিসকভারি', 'রেসপনসিভ ইউআই']::text[],
   'assets/img/projects/reelvault.webp', 'ReelVault movie library', 'https://amran-muhammad.github.io/reelvault/', false, 20),
  ('experiences', 'simple-live', 'Simple Live', null, 'Realtime Video Room', 'রিয়েলটাইম ভিডিও রুম',
   'Video rooms where the host approves every guest. It runs on free hosting, so the first load can take a minute.',
   'ভিডিও রুম, যেখানে হোস্ট প্রতিটি অতিথিকে অনুমোদন দেন। ফ্রি হোস্টিংয়ে চলে, তাই প্রথমবার লোড হতে এক মিনিট লাগতে পারে।',
   array['WebRTC', 'JavaScript', 'Responsive UI']::text[], array['WebRTC', 'JavaScript', 'রেসপনসিভ ইউআই']::text[],
   'assets/img/projects/simple-live.webp', 'Simple Live video room', 'https://simplelive.onrender.com/', false, 30),
  ('saas', 'aspire-learning', 'Aspire Learning', null, 'EdTech Platform', 'এডটেক প্ল্যাটফর্ম',
   'Aspire Learning helps students prepare with exam-board aligned question banks, instant marking, and progress tracking.',
   'Aspire Learning পরীক্ষার বোর্ড অনুযায়ী প্রশ্নব্যাংক, তাৎক্ষণিক মূল্যায়ন ও অগ্রগতি ট্র্যাকিংয়ের মাধ্যমে শিক্ষার্থীদের প্রস্তুতিতে সাহায্য করে।',
   array['Education', 'Question Bank', 'Progress Tracking']::text[], array['শিক্ষা', 'প্রশ্নব্যাংক', 'অগ্রগতি ট্র্যাকিং']::text[],
   'assets/img/projects/aspire.webp', 'Aspire Learning home page', 'https://aspirelearning.uk', false, 40),
  ('saas', 'ezycourse', 'Ezycourse - One platform to build and sell anything', 'EzyCourse - তৈরি ও বিক্রির পূর্ণাঙ্গ প্ল্যাটফর্ম', 'Featured SaaS', 'ফিচার্ড SaaS',
   'An all-in-one platform for building and selling online courses. I contributed front-end and back-end work across many of its modules, and now lead its quality engineering.',
   'অনলাইন কোর্স তৈরি ও বিক্রির পূর্ণাঙ্গ প্ল্যাটফর্ম। এর বহু মডিউলে ফ্রন্টএন্ড ও ব্যাকএন্ডে কাজ করেছি এবং এখন এর কোয়ালিটি ইঞ্জিনিয়ারিংয়ে নেতৃত্ব দিচ্ছি।',
   array['Nextjs', 'Mysql', 'AdonisJS']::text[], null,
   'assets/img/ezycourse/ezy.webp', 'EzyCourse home page screenshot', 'https://ezycourse.com/', true, 50),
  ('saas', 'tenrol', 'Tenrol - The future of hiring', 'Tenrol - নিয়োগের ভবিষ্যৎ', 'HR Tech', 'এইচআর টেক',
   'Hiring software that helps companies recruit employees, run interviews and review candidates.',
   'এই ম্যানেজমেন্ট সফটওয়্যার কর্মী নিয়োগ, সাক্ষাৎকার প্রক্রিয়া ও মূল্যায়ন সহজ করে।',
   array['VueJS', 'Laravel']::text[], null,
   'assets/img/tenrol/ten3.png', 'Tenrol hiring platform screenshot', 'https://tenrol.com/', false, 60),
  ('tools', 'easy-image-editor', 'Easy Image Editor', null, 'Productivity Tool', 'প্রোডাক্টিভিটি টুল',
   '**Upload Image:** Choose an image file to edit.
**Apply Filters:** Adjust filters like brightness and saturation using intuitive controls.
**Edit & Save:** Rotate, flip, and preview changes before saving the edited image.',
   '**ছবি আপলোড:** সম্পাদনার জন্য একটি ছবি বেছে নিন।
**ফিল্টার প্রয়োগ:** সহজ কন্ট্রোল দিয়ে উজ্জ্বলতা ও স্যাচুরেশনের মতো ফিল্টার ঠিক করুন।
**সম্পাদনা ও সংরক্ষণ:** সম্পাদিত ছবি সংরক্ষণের আগে ঘোরান, ফ্লিপ করুন ও পরিবর্তন দেখুন।',
   array['Angular', 'Css', 'TypeScript']::text[], null,
   'assets/img/imageeditor/mainimg.JPG', 'Easy Image Editor screenshot', 'https://imageditor-tpde.vercel.app/', false, 70),
  ('tools', 'voice-to-text-transform', 'Voice to Text Transform', null, 'Voice Tool', 'ভয়েস টুল',
   'Start/Stop Voice Recognition with a clean, intuitive UI 🎙️
**Text-to-Voice Conversion:** Enter text and let the app speak it back!
Modern design with interactive animations, making it user-friendly and engaging.
Responsive layout for seamless use across devices 🌐',
   'সহজ ইন্টারফেসে ভয়েস শনাক্তকরণ শুরু বা বন্ধ করুন 🎙️
**টেক্সট-টু-ভয়েস রূপান্তর:** লেখা দিন এবং অ্যাপকে সেটি পড়ে শোনাতে দিন!
ইন্টারঅ্যাকটিভ অ্যানিমেশনসহ আধুনিক ও ব্যবহারবান্ধব ডিজাইন।
সব ডিভাইসে নির্বিঘ্ন ব্যবহারের জন্য রেসপনসিভ লেআউট 🌐',
   array['Angular', 'Web Speech API', 'TypeScript']::text[], null,
   'assets/img/voice2text/mainimg.JPG', 'Voice to Text app screenshot', 'https://angular-voice-text.vercel.app/', false, 80),
  ('tools', 'invoice-maker', 'Invoice Maker', null, 'Business Utility', 'ব্যবসায়িক ইউটিলিটি',
   'Create an invoice for any kind of store, with fully editable text.
Totals are calculated automatically.
Download the finished invoice as a PDF.',
   'যেকোনো ধরনের দোকানের জন্য সম্পাদনাযোগ্য ইনভয়েস তৈরি করা যায়।
হিসাব স্বয়ংক্রিয়ভাবে সম্পন্ন হয়।
ইনভয়েস তৈরির পর PDF হিসেবে ডাউনলোড করা যায়।',
   array['HTML', 'CSS', 'JavaScript']::text[], null,
   'assets/img/invoice/mainimg.JPG', 'Invoice Maker screenshot', 'https://amran-muhammad.github.io/invoice-maker/', false, 90),
  ('commerce', 'bahrain-unique', 'Bahrain Unique', null, 'E-commerce', 'ই-কমার্স',
   'An online shop for customers in Bahrain, with product categories, a wishlist, a cart and home delivery.',
   'বাহরাইনের গ্রাহকদের জন্য অনলাইন শপ, যেখানে আছে পণ্যের ক্যাটাগরি, উইশলিস্ট, কার্ট ও হোম ডেলিভারি।',
   array['JavaScript', 'NodeJS', 'VueJS', 'Angular', 'MongoDB', 'MySQL']::text[], null,
   'assets/img/bah1.webp', 'Bahrain Unique shop screenshot', 'https://bahrainunique.com/', false, 100)
) as p (category, slug, title, title_bn, label, label_bn, summary, summary_bn, technologies, technologies_bn, thumbnail_path, thumbnail_alt, live_url, is_featured, sort_order)
join public.project_categories c on c.slug = p.category;

-- Only the month and year of these dates are shown.
insert into public.experiences (company, job_title, job_title_bn, start_date, end_date, description, description_bn, is_published) values
  ('AppifyLab', 'Senior Software QA Engineer', 'সিনিয়র সফটওয়্যার কিউএ ইঞ্জিনিয়ার', '2025-11-01', null,
   'I serve as a Senior Software QA Engineer at Appifylab, where I am instrumental in guaranteeing the quality, performance, and reliability of our flagship no-code LMS platform, EzyCourse, and other key SaaS products.

My primary focus is on designing, implementing, and maintaining robust automated testing solutions using Playwright. I leverage this modern framework to conduct extensive end-to-end, cross-browser, and API testing, integrating these reliable checks directly into our CI/CD pipelines to ensure swift and confident deployments.

I am responsible for defining overarching QA strategies, creating detailed test plans, and leading both complex manual and automated testing efforts. Furthermore, I mentor and coach junior QA engineers on automation best practices and collaborate closely with product and development teams to cultivate a comprehensive Quality-First mindset across the organization. Ultimately, my goal is to ensure a flawless and seamless user experience for our global clientele.', 'AppifyLab-এ সিনিয়র সফটওয়্যার কিউএ ইঞ্জিনিয়ার হিসেবে আমি আমাদের প্রধান নো-কোড LMS প্ল্যাটফর্ম EzyCourse এবং অন্যান্য SaaS পণ্যের মান, কার্যক্ষমতা ও নির্ভরযোগ্যতা নিশ্চিত করি।

Playwright ব্যবহার করে শক্তিশালী স্বয়ংক্রিয় টেস্টিং সমাধান ডিজাইন, বাস্তবায়ন ও রক্ষণাবেক্ষণ আমার প্রধান কাজ। দ্রুত ও আত্মবিশ্বাসী ডেপ্লয়মেন্ট নিশ্চিত করতে E2E, ক্রস-ব্রাউজার ও API পরীক্ষা সরাসরি CI/CD পাইপলাইনে যুক্ত করি।

আমি সামগ্রিক কিউএ কৌশল নির্ধারণ, বিস্তারিত টেস্ট পরিকল্পনা তৈরি এবং জটিল ম্যানুয়াল ও স্বয়ংক্রিয় পরীক্ষার নেতৃত্ব দিই। পাশাপাশি জুনিয়র কিউএ ইঞ্জিনিয়ারদের অটোমেশনের সেরা চর্চায় প্রশিক্ষণ দিই এবং প্রতিষ্ঠানে কোয়ালিটি-ফার্স্ট মানসিকতা গড়ে তুলতে প্রোডাক্ট ও ডেভেলপমেন্ট দলের সঙ্গে কাজ করি।', true),
  ('YO Tech Limited', 'Senior Software Developer', 'সিনিয়র সফটওয়্যার ডেভেলপার', '2023-08-01', '2025-11-01',
   'I''ve delivered tailored tech solutions aligning with client goals, including REST APIs and Web apps. My role spanned analysis, design, development, and deployment, with a focus on leading the flagship website creation. Committed to building a strong, innovative core, I seamlessly integrate advancements while upholding industry best practices.', 'ক্লায়েন্টের লক্ষ্য অনুযায়ী REST API ও ওয়েব অ্যাপসহ কাস্টম প্রযুক্তি সমাধান দিয়েছি। বিশ্লেষণ, ডিজাইন, ডেভেলপমেন্ট ও ডেপ্লয়মেন্টের পাশাপাশি প্রধান ওয়েবসাইট তৈরিতে নেতৃত্ব দিয়েছি এবং ইন্ডাস্ট্রির সেরা চর্চা বজায় রেখেছি।', true),
  ('AppifyLab', 'Senior Software Engineer', 'সিনিয়র সফটওয়্যার ইঞ্জিনিয়ার', '2023-05-01', '2023-07-01',
   'I focused on Adonis, Laravel, Vue, React, and DevOps, crafting, sustaining, and managing applications. I offered tech guidance and mentorship to juniors, impacting architecture, design choices, and deployment procedures.', 'Adonis, Laravel, Vue, React ও DevOps ব্যবহার করে অ্যাপ্লিকেশন তৈরি, রক্ষণাবেক্ষণ ও পরিচালনা করেছি। জুনিয়রদের কারিগরি দিকনির্দেশনা ও মেন্টরিং দিয়েছি এবং আর্কিটেকচার, ডিজাইন ও ডেপ্লয়মেন্ট সিদ্ধান্তে অবদান রেখেছি।', true),
  ('Lehoa', 'Mentor, IT Team', 'মেন্টর, আইটি টিম', '2022-05-01', '2023-10-01',
   'I led and evaluated software from Lehoa IT, supervising Vue, Nuxt, and Express.js web app development. Upholding top-tier quality, performance, and user experience remained my priority throughout.', 'Lehoa IT-এর সফটওয়্যার কার্যক্রমে নেতৃত্ব ও মূল্যায়ন করেছি এবং Vue, Nuxt ও Express.js ওয়েব অ্যাপ ডেভেলপমেন্ট তত্ত্বাবধান করেছি। মান, কার্যক্ষমতা ও ব্যবহারকারীর অভিজ্ঞতা ছিল সর্বোচ্চ অগ্রাধিকার।', true),
  ('Human Capital Group WLL, Doha - Qatar', 'System Developer', 'সিস্টেম ডেভেলপার', '2021-08-01', '2023-02-01',
   'I developed websites with Laravel, Vue, and utilized ERPNEXT for HRMS. Proficient in Python, JavaScript, jQuery, HTML, CSS, and SCSS, I created SaaS-based apps and coded customer front-end applications. Additionally, I oversaw hosting, server setups for domains, and configured cloud platforms, including AWS services like LightSail, EC2, S3, SES, and Route 53.', 'Laravel ও Vue দিয়ে ওয়েবসাইট তৈরি এবং HRMS-এর জন্য ERPNEXT ব্যবহার করেছি। Python, JavaScript, jQuery, HTML, CSS ও SCSS দিয়ে SaaS অ্যাপ ও গ্রাহকমুখী ফ্রন্টএন্ড তৈরি করেছি। হোস্টিং, ডোমেইন সার্ভার এবং LightSail, EC2, S3, SES ও Route 53-সহ AWS সেবা কনফিগার করেছি।', true),
  ('YO Tech Limited', 'Software Developer', 'সফটওয়্যার ডেভেলপার', '2020-09-01', '2021-07-01',
   'I built strong web apps with Angular, Node.js, and Express.js, integrating secure payment methods for smooth transactions and ensuring efficient, user-friendly solutions.', 'Angular, Node.js ও Express.js দিয়ে শক্তিশালী ওয়েব অ্যাপ তৈরি করেছি এবং নির্বিঘ্ন লেনদেনের জন্য নিরাপদ পেমেন্ট ব্যবস্থা যুক্ত করেছি।', true),
  ('AppifyLab', 'Software Engineer', 'সফটওয়্যার ইঞ্জিনিয়ার', '2019-09-01', '2020-09-01',
   'I engaged in both front-end and back-end development, demonstrating proficiency across programming languages, frameworks, and databases. I ensured the smooth integration of components, resulting in dynamic web solutions.', 'ফ্রন্টএন্ড ও ব্যাকএন্ড উভয় ডেভেলপমেন্টে কাজ করেছি এবং বিভিন্ন প্রোগ্রামিং ভাষা, ফ্রেমওয়ার্ক ও ডেটাবেজ ব্যবহার করেছি। কম্পোনেন্টগুলোর নির্বিঘ্ন সমন্বয়ের মাধ্যমে গতিশীল ওয়েব সমাধান তৈরি করেছি।', true);

insert into public.education (institution, degree, degree_bn, start_date, end_date, is_published) values
  ('Leading University, Sylhet', 'Bachelor of Science in Computer Science & Engineering', 'কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিংয়ে স্নাতক', '2015-01-01', '2018-12-01', true),
  ('Sylhet Government College, Sylhet', 'HSC', null, '2012-07-01', '2014-06-01', true),
  ('Balaganj D N High School, Balaganj - Sylhet', 'SSC', null, '2007-01-01', '2011-01-01', true);

commit;
