import { Box, Heading, Text, Button, Stack } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Box textAlign="center" py={20}>
      <Stack spacing={4} align="center">
        <Heading size="3xl" bgGradient="linear(to-r, brand.400, brand.600)" bgClip="text">
          404
        </Heading>
        <Text color="gray.500">Page not found</Text>
        <Button as={RouterLink} to="/" mt={4}>
          {t("nav.dashboard")}
        </Button>
      </Stack>
    </Box>
  );
}
