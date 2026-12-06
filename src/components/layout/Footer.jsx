import { Link } from "react-router-dom";
import { Container, Logo } from "../common";

const LINKS = [
  { name: "Home", url: "/" },
  { name: "Write", url: "/add-post" },
];

// Product footer — developer details live on the account page.
function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 bg-slate-50">
      <Container>
        <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <Link to="/" className="flex items-center gap-3">
            <Logo className="w-8 h-8" />
            <div className="leading-tight">
              <p className="font-semibold text-slate-800">Lafz Diary</p>
              <p className="text-xs">A diary of words</p>
            </div>
          </Link>

          <nav className="flex items-center gap-5">
            {LINKS.map((link) => (
              <Link key={link.url} to={link.url} className="hover:text-indigo-600 transition-colors">
                {link.name}
              </Link>
            ))}
          </nav>

          <p className="text-xs">&copy; {new Date().getFullYear()} Lafz Diary</p>
        </div>
      </Container>
    </footer>
  );
}

export default Footer;
