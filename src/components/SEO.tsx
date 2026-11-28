import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  path?: string; // e.g. "/news"
  noindex?: boolean;
  type?: "website" | "article";
  structuredData?: Record<string, unknown>;
}

const SITE = "https://www.pa-fc.uk";

export const SEO = ({ title, description, keywords, path = "/", noindex, type = "website", structuredData }: SEOProps) => {
  const { pathname } = useLocation();
  const url = `${SITE}${pathname || path}`;
  const privatePage = ["/shop/checkout", "/shop/complete", "/kit", "/parent-home", "/homework/scenarios"].includes(pathname);
  const summary = description.length > 160
    ? `${description.slice(0, 157).replace(/\s+\S*$/, "")}...`
    : description;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={summary} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={summary} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={summary} />
      {(noindex || privatePage) && <meta name="robots" content="noindex,nofollow" />}
      {structuredData && <script type="application/ld+json">{JSON.stringify(structuredData).replace(/</g, "\\u003c")}</script>}
    </Helmet>
  );
};

export default SEO;
