import { View, Text, TextInput } from "react-native";
import { useRouter } from "expo-router";
export default function TextField({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = "default",
  className = "",
  inputClassName = "",
  ...props
}) {
  return (
    <View className={`w-full mb-4 ${className}`}>
      {/* Label */}
      {label && <Text className="mb-1 text-gray-700 font-medium">{label}</Text>}

      {/* Input */}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        className={`
          border border-gray-300 rounded-xl px-4 py-3 
          text-base text-gray-900 
          focus:border-blue-500 
          ${inputClassName}
        `}
        placeholderTextColor="#9CA3AF"
        {...props}
      />
    </View>
  );
}
