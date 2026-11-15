import { PublicPage, publicMetadata, type PublicProps } from "@/components/public-page";

export const generateMetadata = (props: PublicProps) => publicMetadata(props, "referrals");
export default function Page(props: PublicProps) {
  return <PublicPage {...props} page="referrals" />;
}
