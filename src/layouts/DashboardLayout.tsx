import {
  Box,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  Flex,
  useDisclosure,
  useColorModeValue,
} from "@chakra-ui/react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";
import { Navbar } from "../components/Navbar";

export function DashboardLayout() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const mainBg = useColorModeValue("gray.50", "gray.900");

  return (
    <Flex h="100vh" overflow="hidden">
      <Box display={{ base: "none", md: "block" }} h="full">
        <Sidebar />
      </Box>

      <Drawer isOpen={isOpen} onClose={onClose} placement="start">
        <DrawerOverlay />
        <DrawerContent>
          <Sidebar onNavigate={onClose} />
        </DrawerContent>
      </Drawer>

      <Flex direction="column" flex="1" overflow="hidden">
        <Navbar onOpenSidebar={onOpen} />
        <Box as="main" flex="1" overflowY="auto" bg={mainBg} p={{ base: 4, md: 6, lg: 8 }}>
          <Outlet />
        </Box>
      </Flex>
    </Flex>
  );
}
