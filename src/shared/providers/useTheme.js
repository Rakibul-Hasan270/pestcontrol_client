import { useContext } from "react";
import { ThemeContext } from "@/shared/providers/ThemeContext.js";

export const useTheme = () => useContext(ThemeContext);