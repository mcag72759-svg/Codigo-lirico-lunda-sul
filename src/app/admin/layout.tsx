import type { Metadata } from "next";

// Keep private administration routes out of search results. This is not an
// access-control mechanism: every admin page and API must still verify the
// administrator session and permissions on the server.
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
