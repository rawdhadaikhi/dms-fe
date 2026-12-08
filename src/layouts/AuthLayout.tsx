import { Box, Flex, HStack, Image, Stack, useColorModeValue } from "@chakra-ui/react";
import { Outlet } from "react-router-dom";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ColorModeToggle } from "../components/ColorModeToggle";

export function AuthLayout() {
  const bg = useColorModeValue("gray.50", "gray.900");
  return (
    <Flex minH="100vh" bg={bg} align="center" justify="center" p={4} >
      <HStack position="absolute" top={4} insetInlineEnd={4}>
        <LanguageSwitcher />
        <ColorModeToggle />
      </HStack>
      <Stack w="full" maxW="md" spacing={6} align="center">
        <Image src="/idms-logo.svg" alt="IDMS" h="56px" />
        <Box w="full">
          <Outlet />
        </Box>
      </Stack>
    </Flex>
  );
}
