/** Any address the site does not have: shows not-found.tsx inside the site's own layout. */
import { notFound } from 'next/navigation';

export const generateStaticParams = () => [];

export default function Missing() {
  notFound();
}
