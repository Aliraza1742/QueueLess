import { motion } from "framer-motion";

const Card = ({ children, className = "", hover = true, padding = true, onClick }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      whileHover={hover ? { y: -5, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" } : {}}
      onClick={onClick}
      className={`bg-white border border-border rounded-2xl ${padding ? 'p-6' : ''} ${hover ? 'transition-all duration-300' : ''} shadow-sm ${className}`}
    >
      {children}
    </motion.div>
  );
};

export default Card;
