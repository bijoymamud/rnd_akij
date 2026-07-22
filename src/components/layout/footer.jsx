import Link from "next/link";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-background">
      <div className="container px-4 md:px-8 max-w-screen-2xl mx-auto py-12 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center space-x-2 font-bold text-xl mb-4">
              Acme SaaS
            </Link>
            <p className="text-muted-foreground text-sm max-w-xs leading-relaxed">
              Empowering modern teams to build beautiful, fast, and scalable web applications with ease directly from our Next.js dashboard template.
            </p>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-tight text-foreground">Product</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Features</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Pricing</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Changelog</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Documentation</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-tight text-foreground">Company</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">About Us</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Careers</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Blog</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Contact</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-tight text-foreground">Legal</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Terms of Service</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-foreground transition-colors">Cookie Policy</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t pt-8 flex flex-col md:flex-row items-center justify-between text-sm text-muted-foreground">
          <p>© {currentYear} Acme SaaS. All rights reserved.</p>
          <div className="flex space-x-4 mt-4 md:mt-0">
            <Link href="#" className="hover:text-foreground transition-colors">
              Twitter
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              GitHub
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Discord
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
