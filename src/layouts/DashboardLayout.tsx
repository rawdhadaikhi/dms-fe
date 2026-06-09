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

export function DashboardLayout() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const mainBg = useColorModeValue("gray.50", "gray.900");

  // Version history needs full-height layout — no padding, no scroll on the container.
  // All other pages use the standard padded scrollable container.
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
          /*
           * Full-height page (version history).
           * Matches exactly how Document Detail looks:
           * - No padding on the container (Document Detail has its own internal padding)
           * - overflow hidden so the page controls its own scroll areas
           * - bg matches the app background
           * The page itself (DocumentVersionHistoryPage) renders its own toolbar
           * flush to the top, identical to how DocumentDetailPage renders its breadcrumb.
           */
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
          /*
           * Standard scrollable page (Dashboard, Documents, Users, etc.)
           * Padding creates the visual gap seen on all regular pages.
           */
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