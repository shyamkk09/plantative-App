import {
    TouchableOpacity,
    Text,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacityProps,
    ViewStyle,
    TextStyle
} from "react-native";
import { COLORS, SPACING, RADIUS } from "../constants/theme";

interface ButtonProps extends TouchableOpacityProps {
    title: string;
    loading?: boolean;
    variant?: "primary" | "secondary" | "outline" | "danger";
    size?: "sm" | "md" | "lg";
    style?: ViewStyle;
    textStyle?: TextStyle;
}

export const Button = ({
    title,
    loading,
    variant = "primary",
    size = "md",
    style,
    textStyle,
    disabled,
    ...props
}: ButtonProps) => {
    const getVariantStyle = () => {
        switch (variant) {
            case "secondary":
                return { backgroundColor: COLORS.secondary };
            case "outline":
                return {
                    backgroundColor: "transparent",
                    borderWidth: 1,
                    borderColor: COLORS.primary
                };
            case "danger":
                return { backgroundColor: COLORS.error };
            default:
                return { backgroundColor: COLORS.primary };
        }
    };

    const getTextStyle = () => {
        switch (variant) {
            case "outline":
                return { color: COLORS.primary };
            default:
                return { color: COLORS.white };
        }
    };

    const getSizeStyle = () => {
        switch (size) {
            case "sm":
                return { paddingVertical: 8, paddingHorizontal: 16 };
            case "lg":
                return { paddingVertical: 18, paddingHorizontal: 32 };
            default:
                return { paddingVertical: 14, paddingHorizontal: 24 };
        }
    };

    return (
        <TouchableOpacity
            style={[
                styles.base,
                getVariantStyle(),
                getSizeStyle(),
                (disabled || loading) && styles.disabled,
                style
            ]}
            disabled={disabled || loading}
            activeOpacity={0.7}
            {...props}
        >
            {loading ? (
                <ActivityIndicator color={variant === "outline" ? COLORS.primary : COLORS.white} />
            ) : (
                <Text style={[styles.text, getTextStyle(), textStyle]}>
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    base: {
        borderRadius: RADIUS.md,
        alignItems: "center",
        justifyContent: "center",
    },
    text: {
        fontSize: 16,
        fontWeight: "700",
    },
    disabled: {
        opacity: 0.6,
    },
});
