import apiClient from './apiClient';

export type AuthMessageResponse = {
    detail: string;
};

export const confirmAccountActivation = async (
    email: string,
    otpCode: string
): Promise<AuthMessageResponse> => {
    const response = await apiClient.post<AuthMessageResponse>(
        '/auth/users/activate/confirm/',
        {
            email: email.trim(),
            otp_code: otpCode.trim(),
        }
    );
    return response.data;
};

export const resendAccountActivation = async (
    email: string
): Promise<AuthMessageResponse> => {
    const response = await apiClient.post<AuthMessageResponse>(
        '/auth/users/activate/resend/',
        {
            email: email.trim(),
        }
    );
    return response.data;
};

export const requestPasswordReset = async (
    email: string
): Promise<AuthMessageResponse> => {
    const response = await apiClient.post<AuthMessageResponse>(
        '/auth/forgot-password/',
        {
            email: email.trim(),
        }
    );
    return response.data;
};

export const confirmPasswordReset = async (
    email: string,
    token: string,
    password: string,
    confirmPassword: string
): Promise<AuthMessageResponse> => {
    const response = await apiClient.post<AuthMessageResponse>(
        '/auth/reset-password/confirm/',
        {
            email: email.trim(),
            token: token.trim(),
            password,
            confirm_password: confirmPassword,
        }
    );
    return response.data;
};
