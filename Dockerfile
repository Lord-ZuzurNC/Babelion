FROM ubuntu:24.04
COPY --chmod=755 server/target/release/babelion-server /usr/bin/babelion-server
COPY client/dist/ /usr/share/babelion-server/www/
ENV BABELION_BIND=0.0.0.0:8080
EXPOSE 8080
USER 65534:65534
ENTRYPOINT ["/usr/bin/babelion-server"]
