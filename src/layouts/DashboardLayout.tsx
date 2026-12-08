// layouts/DashboardLayout.tsx

import {
  Box,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  Flex,
  useDisclosure,
  useColorModeValue,
} from "@chakra-ui/react";
import { Outlet, useMatch } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";
import { Navbar } from "../components/Navbar";
import { useSSENotifications } from "../hooks/useSSeNotifications";

export function DashboardLayout() {
  useSSENotifications();                          // ← opens SSE once while logged in

  const { isOpen, onOpen, onClose } = useDisclosure();
  const mainBg = useColorModeValue("gray.50", "gray.900");

  const isVersionHistory = useMatch("/documents/:id/history");
  const isFullHeightPage = Boolean(isVersionHistory);

  return (
    <Flex h="100vh" overflow="hidden">

      {/* Desktop sidebar nav */}
      <Box display={{ base: "none", md: "block" }} h="full" flexShrink={0}>
        <Sidebar />
      </Box>

      {/* Mobile sidebar drawer */}
      <Drawer isOpen={isOpen} onClose={onClose} placement="start">
        <DrawerOverlay />
        <DrawerContent>
          <Sidebar onNavigate={onClose} />
        </DrawerContent>
      </Drawer>

      {/* Right column: navbar + page content */}
      <Flex direction="column" flex={1} overflow="hidden" minW={0}>
        <Navbar onOpenSidebar={onOpen} />

        {isFullHeightPage ? (
          <Box
            as="main"
            flex={1}
            overflow="hidden"
            display="flex"
            flexDirection="column"
            bg={mainBg}
          >
            <Outlet />
          </Box>
        ) : (
          <Box
            as="main"
            flex={1}
            overflowY="auto"
            bg={mainBg}
            p={{ base: 4, md: 6, lg: 8 }}
          >
            <Outlet />
          </Box>
        )}
      </Flex>
    </Flex>
  );
}