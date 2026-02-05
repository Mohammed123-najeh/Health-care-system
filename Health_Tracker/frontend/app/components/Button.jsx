import { Pressable, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
export default function Button({ 
  title, 
  onPress, 
  variant = "primary", 
  disabled = false, 
  className = "",
  textClassName = "",
  gradientColors = ["#6366f1", "#06b6d4"],
  gradientStart = { x: 0, y: 0 },
  gradientEnd = { x: 1, y: 0 }
}) {
  // Define styles for different button variants
  const baseStyle =
    "px-4 py-3 rounded-2xl items-center justify-center relative overflow-hidden";

  const variants = {
    primary: "bg-blue-600",
    secondary: "bg-gray-600",
    danger: "bg-red-600",
    gradient: "",
    outline: "bg-transparent border border-cyan-400"
  };

  const disabledStyle = "opacity-50";

  const defaultTextColor = variant === "outline" ? "text-black" : "text-white";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${disabled ? disabledStyle : ""} ${className} `}
    >
      {variant === "gradient" && (
        <LinearGradient
          colors={gradientColors}
          start={gradientStart}
          end={gradientEnd}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      )}
      <Text className={`${defaultTextColor} font-semibold ${textClassName}`}>{title}</Text>
    </Pressable>
  );
}
