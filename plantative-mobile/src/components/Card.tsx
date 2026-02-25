import { View, StyleSheet, ViewStyle, ViewProps } from "react-native";
import { COLORS, RADIUS, SHADOWS, SPACING } from "../constants/theme";

interface CardProps extends ViewProps {
    children: React.ReactNode;
    style?: ViewStyle;
    variant?: "flat" | "elevated" | "outlined";
}

export const Card = ({ children, style, variant = "elevated", ...props }: CardProps) => {
    return (
        <View
            style={[
                styles.base,
                variant === "elevated" && SHADOWS.medium,
                variant === "outlined" && styles.outlined,
                style
            ]}
            {...props}
        >
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    base: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
    },
    outlined: {
        borderWidth: 1,
        borderColor: COLORS.border,
    },
});
