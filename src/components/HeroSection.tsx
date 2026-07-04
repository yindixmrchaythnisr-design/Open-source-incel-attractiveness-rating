import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Scan, Shield, Zap, Trophy } from "lucide-react";
import GlassCard from "./GlassCard";
import { useNavigate } from "react-router-dom";

const features = [
  {
    icon: Scan,
    title: "32 Precision Metrics",
    description: "Scientifically-derived facial measurements with iris calibration"
  },
  {
    icon: Zap,
    title: "Real-Time Analysis",
    description: "Camera & static analysis with instant landmark tracking"
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Local browser execution: your data is never uploaded to the cloud"
  },
  {
    icon: Trophy,
    title: "Global Leaderboard",
    description: "Compare your harmony score with others worldwide"
  }
];

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 py-20 overflow-hidden">
      {/* Hero Content */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-12 z-10"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="inline-block mb-4"
        >
          <span className="px-4 py-2 rounded-full glass text-sm text-primary/95 font-semibold">
            Advanced Facial Analysis Technology
          </span>
        </motion.div>

        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
          <span className="text-foreground">Discover Your</span>
          <br />
          <span className="bg-gradient-to-r from-primary via-purple-400 to-indigo-300 bg-clip-text text-transparent text-glow">
            Facial Harmony Score
          </span>
        </h1>

        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Unlock the science of facial aesthetics with our precision analysis.
          Get precise measurements, harmony scores, and personalized insights.
        </p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Button
            size="lg"
            onClick={() => navigate("/analyze")}
            className="text-lg px-8 py-6 glow-primary-strong hover:scale-105 transition-transform"
          >
            <Scan className="mr-2 h-5 w-5" />
            Start Analysis
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/leaderboard")}
            className="text-lg px-8 py-6 hover:glow-primary transition-all"
          >
            <Trophy className="mr-2 h-5 w-5" />
            View Leaderboard
          </Button>
        </motion.div>
      </motion.div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl w-full z-10 mt-8">
        {features.map((feature, index) => (
          <GlassCard key={feature.title} delay={0.5 + index * 0.1}>
            <feature.icon className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-foreground">
              {feature.title}
            </h3>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </GlassCard>
        ))}
      </div>

      {/* Decorative Elements */}
      <div className="absolute top-1/4 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse" />
    </section>
  );
};

export default HeroSection;
