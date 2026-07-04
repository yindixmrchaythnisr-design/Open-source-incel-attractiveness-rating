import { Link } from "react-router-dom";
import { Scan } from "lucide-react";

const Footer = () => {
  return (
    <footer className="relative z-0 border-t border-border bg-card/50 backdrop-blur-sm mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Scan className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-sm font-bold text-foreground">Personalityrating</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              AI-powered facial harmony analysis. Educational student research project.
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Navigation</h4>
            <nav className="flex flex-col gap-2">
              <Link to="/" className="text-xs text-muted-foreground hover:text-primary transition-colors">Home</Link>
              <Link to="/analyze" className="text-xs text-muted-foreground hover:text-primary transition-colors">Analyze</Link>
              <Link to="/leaderboard" className="text-xs text-muted-foreground hover:text-primary transition-colors">Leaderboard</Link>
            </nav>
          </div>

          {/* Legal */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Legal</h4>
            <nav className="flex flex-col gap-2">
              <Link to="/privacy" className="text-xs text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="text-xs text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link>
              <Link to="/support" className="text-xs text-muted-foreground hover:text-primary transition-colors">Support</Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border text-center">
          <p className="text-xs text-muted-foreground/60">
            © 2026 Personalityrating · Student Research Project · All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
