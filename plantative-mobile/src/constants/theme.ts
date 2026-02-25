export const COLORS = {
    primary: "#2E7D32",
    primaryLight: "#4CAF50",
    primaryDark: "#1B5E20",
    secondary: "#FFC107",
    background: "#F4FCF4",
    card: "#FFFFFF",
    text: "#1A1A1A",
    textSecondary: "#666666",
    border: "#E0E0E0",
    error: "#D32F2F",
    success: "#388E3C",
    info: "#1976D2",
    white: "#FFFFFF",
};

export const SPACING = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
};

export const RADIUS = {
    sm: 8,
    md: 12,
    lg: 20,
    full: 9999,
};

export const SHADOWS = {
    light: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    medium: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
};

const theme = {
    COLORS,
    SPACING,
    RADIUS,
    SHADOWS,
};

export default theme;
