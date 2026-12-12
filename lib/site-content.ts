export const SITE_URL = "https://www.celeroncoder.com";
export const SITE_NAME = "Khushal Bhardwaj";
// GitHub avatar, served by GitHub so it works on every deployment.
export const SITE_IMAGE = {
  url: "https://avatars.githubusercontent.com/u/76873719?v=4",
  width: 375,
  height: 375,
  alt: "Khushal Bhardwaj",
} as const;
export const TWITTER_HANDLE = "@celeroncoder";
// RSS <link rel="alternate">. Pages that set `alternates` replace the layout's, so they spread this in.
export const FEED_ALTERNATE = {
  "application/rss+xml": [{ url: "/rss.xml", title: SITE_NAME }],
};

export const profile = {
  name: "Khushal Bhardwaj",
  email: "celeroncoder@gmail.com",
} as const;

export const socialLinks = [
  { name: "GitHub", url: "https://github.com/celeroncoder" },
  { name: "Twitter", url: "https://twitter.com/celeroncoder" },
  { name: "LinkedIn", url: "https://linkedin.com/in/celeroncoder" },
] as const;

export const writingLinks = [
  { name: "Dev.to", url: "https://dev.to/celeron" },
  { name: "Hashnode", url: "https://hashnode.com/@celeroncoder" },
  { name: "Medium", url: "https://medium.com/@celeroncoder" },
] as const;
