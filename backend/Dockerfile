# cdk dockerfile 
# https://github.com/contino/docker-aws-cdk/blob/master/Dockerfile

ARG ALPINE_VERSION=3.18.7
ARG AWS_CDK_VERSION=2.1019.0

FROM alpine:${ALPINE_VERSION}

RUN apk -v --no-cache --update add \
        nodejs \
        npm \
        python3 \
        ca-certificates \
        groff \
        less \
        bash \
        make \
        curl \
        wget \
        zip \
        git \
        && \
    update-ca-certificates && \
    npm install -g aws-cdk@${AWS_CDK_VERSION} && \
    npm install -g aws-cdk-local

VOLUME [ "/root/.aws" ]
VOLUME [ "/opt/app" ]

# preparing cdk build
COPY . /code/
WORKDIR /code
RUN cd /code && npm install
# apk for pip on alpine might complain on pip3 (no such package). bypass:
RUN python3 -m ensurepip
RUN pip3 install --no-cache --upgrade pip setuptools

