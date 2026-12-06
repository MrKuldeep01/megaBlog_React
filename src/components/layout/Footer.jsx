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
        <div className="py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-500">
          <Link to="/" className="flex items-center gap-2">
            <Logo className="w-6 h-6" />
            <span className="font-semibold text-slate-700">Lafz Diary</span>
            <span className="hidden sm:inline text-slate-400">· A diary of words</span>
          </Link>

          <nav className="flex items-center gap-4">
            {LINKS.map((link) => (
              <Link key={link.url} to={link.url} className="hover:text-indigo-600 transition-colors">
                {link.name}
              </Link>
            ))}
          </nav>

          <p>&copy; {new Date().getFullYear()} Lafz Diary</p>
        </div>
      </Container>
    </footer>
  );
}

export default Footer;
