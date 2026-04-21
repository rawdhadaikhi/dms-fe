import { extendTheme, type ThemeConfig } from "@chakra-ui/react";

const config: ThemeConfig = {
  initialColorMode: "light",
  useSystemColorMode: false,
};

const colors = {
  brand: {
    50: "#e8f1ff",
    100: "#c5d7ff",
    200: "#9fbcff",
    300: "#78a0ff",
    400: "#5285ff",
    500: "#2e6bff",
    600: "#1f54cc",
    700: "#173d99",
    800: "#0f2766",
    900: "#061133",
  },
};

const theme = extendTheme({
  config,
  colors,
  fonts: {
    heading: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    body: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
  },
  styles: {
    global: (props: { colorMode: "light" | "dark" }) => ({
      body: {
        bg: props.colorMode === "dark" ? "gray.900" : "gray.50",
        color: props.colorMode === "dark" ? "gray.100" : "gray.800",
      },
    }),
  },
  components: {
    Button: {
      defaultProps: { colorScheme: "brand" },
    },
    Card: {
      baseStyle: (props: { colorMode: "light" | "dark" }) => ({
        container: {
          bg: props.colorMode === "dark" ? "gray.800" : "white",
        },
      }),
    },
  },
});

export default theme;
