export function Footer() {
  return (
    <footer className="border-t border-gray-200 py-8 text-center text-sm text-gray-500 dark:border-gray-800">
      <div className="container">
        © {new Date().getFullYear()} Shop, Inc. Built with Next.js, TypeScript & Stripe.
      </div>
    </footer>
  );
}
