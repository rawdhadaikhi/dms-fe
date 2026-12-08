import React from 'react';
import { Box, Icon } from '@chakra-ui/react';
import { FiCheck } from 'react-icons/fi';

interface CustomStepIndicatorProps {
  index: number;
  currentStep: number;
  color: string;
}

const CustomStepIndicator: React.FC<CustomStepIndicatorProps> = ({
  index,
  currentStep,
  color,
}) => {
  const isComplete = index < currentStep;
  const isActive   = index === currentStep;

  return (
    <Box
      flexShrink={0}
      w="32px"
      h="32px"
      borderRadius="full"
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg={isComplete || isActive ? color : 'transparent'}
      border="2px solid"
      borderColor={color}
      color={isComplete || isActive ? 'white' : color}
      fontSize="sm"
      fontWeight="bold"
      transition="all 0.2s"
    >
      {isComplete ? <Icon as={FiCheck} boxSize={4} /> : index + 1}
    </Box>
  );
};

export default CustomStepIndicator;